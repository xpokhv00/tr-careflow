import axios from 'axios'
import { patientEditSession } from './patientEditSession'

const api = axios.create({ baseURL: '/api/v1' })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  const edit = patientEditSession.current
  if (edit?.ready && /^(post|put|patch|delete)$/.test(config.method ?? '') && !config.url?.includes('/edit-lock/')) {
    config.headers['X-Patient-Edit-Token'] = edit.token
  }
  return config
})

api.interceptors.response.use(response => response, error => {
  const edit = patientEditSession.current
  if (edit && error.response?.status === 423 && error.config?.headers?.['X-Patient-Edit-Token'] === edit.token) {
    edit.lost(error.response.data.error)
  }
  return Promise.reject(error)
})

export default api
