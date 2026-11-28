import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Card, Title, Select, Option, Button, FlexBox, BusyIndicator, MessageStrip, Label } from '@ui5/webcomponents-react'
import axios from 'axios'

interface DevUser { uzivatelID: number; externalID: string; fullName: string; role: string }

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as any)?.from?.pathname ?? '/serie'

  const [users, setUsers] = useState<DevUser[]>([])
  const [selected, setSelected] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    axios.get<DevUser[]>('/api/v1/auth/dev-users')
      .then(r => { setUsers(r.data); if (r.data.length) setSelected(String(r.data[0].uzivatelID)) })
      .catch(() => setError('Nepodařilo se načíst seznam uživatelů'))
  }, [])

  const handleLogin = async () => {
    if (!selected) return
    setLoading(true)
    setError('')
    try {
      const { data } = await axios.post('/api/v1/auth/dev-token', { uzivatelId: Number(selected) })
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      navigate(from, { replace: true })
    } catch {
      setError('Přihlášení se nezdařilo')
    } finally {
      setLoading(false)
    }
  }

  return (
    <FlexBox
      direction="Column"
      alignItems="Center"
      justifyContent="Center"
      style={{ minHeight: '100vh', background: 'var(--sapBackgroundColor)' }}
    >
      <Card style={{ width: 380, padding: '32px 24px' }}>
        <FlexBox direction="Column" gap="16px">
          <Title level="H3" style={{ textAlign: 'center', marginBottom: 8 }}>RT-CareFlow</Title>
          <Label style={{ color: 'var(--sapContent_LabelColor)', textAlign: 'center', display: 'block', marginBottom: 8 }}>
            Přihlášení (vývojové prostředí)
          </Label>

          {error && <MessageStrip design="Negative" hideCloseButton>{error}</MessageStrip>}

          <FlexBox direction="Column" gap="6px">
            <Label required>Uživatel</Label>
            <Select
              onChange={(e: any) => setSelected(e.detail.selectedOption.value)}
              style={{ width: '100%' }}
            >
              {users.map(u => (
                <Option key={u.uzivatelID} value={String(u.uzivatelID)}>
                  {u.fullName} ({u.role})
                </Option>
              ))}
            </Select>
          </FlexBox>

          <Button
            design="Emphasized"
            onClick={handleLogin}
            disabled={loading || !selected}
            style={{ width: '100%' }}
          >
            {loading ? <BusyIndicator active size="S" /> : 'Přihlásit se'}
          </Button>
        </FlexBox>
      </Card>
    </FlexBox>
  )
}
