import { useEffect, useRef, useState } from 'react'
import { isAxiosError } from 'axios'
import api from '../api/client'
import { patientEditSession, type PatientEditSession } from '../api/patientEditSession'

const acquireTimeoutMs = 30000

function createLeaseToken() {
  if (crypto.randomUUID) return crypto.randomUUID()

  // randomUUID requires HTTPS, while getRandomValues is also available on HTTP.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
}

const leasePath = ({ patientId, token }: PatientEditSession) => `/pacienti/${patientId}/edit-lock/${token}`
const leaseError = (error: unknown) =>
  isAxiosError<{ error: string }>(error) && error.response?.status === 423
    ? error.response.data.error
    : 'Zámek pacienta se nepodařilo získat. Zkuste to znovu.'

export function usePatientEditLock(scope?: string | number) {
  const session = useRef<PatientEditSession>()
  const heartbeat = useRef<number>()
  const mounted = useRef(false)
  const [ready, setReady] = useState(false)
  const [working, setWorking] = useState(false)
  const [message, setMessage] = useState('')

  const clear = () => {
    const current = session.current
    session.current = undefined
    window.clearInterval(heartbeat.current)
    if (patientEditSession.current === current) patientEditSession.current = undefined
    return current
  }

  const release = async () => {
    const current = clear()
    setReady(false)
    setWorking(false)
    if (current?.ready) await api.delete(leasePath(current)).catch(() => {})
  }

  useEffect(() => {
    mounted.current = true
    setReady(false)
    setWorking(false)
    setMessage('')
    return () => {
      mounted.current = false
      const current = clear()
      if (current?.ready) void api.delete(leasePath(current)).catch(() => {})
    }
  }, [scope])

  const acquire = async (patientId: number): Promise<boolean> => {
    if (!mounted.current) return false
    setMessage('')
    if (session.current?.patientId === patientId) return session.current.ready
    if (patientEditSession.current) {
      setMessage('Nejprve dokončete probíhající úpravy pacienta.')
      return false
    }

    const current: PatientEditSession = {
      patientId,
      token: createLeaseToken(),
      ready: false,
      lost: error => {
        if (session.current !== current) return
        release()
        setMessage(error)
      }
    }
    session.current = current
    patientEditSession.current = current
    setWorking(true)

    try {
      await api.put(leasePath(current), null, { params: { acquire: true }, timeout: acquireTimeoutMs })
      if (session.current !== current) {
        void api.delete(leasePath(current)).catch(() => {})
        return false
      }
      current.ready = true
      setReady(true)
      let lastRenewed = Date.now()
      heartbeat.current = window.setInterval(() => {
        void api.put(leasePath(current), null, { timeout: 8000 })
          .then(() => { lastRenewed = Date.now() })
          .catch(error => {
            if ((isAxiosError(error) && error.response?.status === 423) || Date.now() - lastRenewed >= 80000) {
              current.lost('Platnost zámku vypršela. Otevřete úpravy znovu.')
            }
          })
      }, 20000)
      return true
    } catch (error) {
      if (session.current === current) {
        clear()
        setMessage(leaseError(error))
      }
      return false
    } finally {
      if (mounted.current && (!session.current || session.current === current)) setWorking(false)
    }
  }

  return { acquire, release, ready, working, message }
}
