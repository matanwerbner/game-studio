import axios from 'axios'

// Generate or retrieve a persistent session ID for likes
function getSessionId(): string {
  const key = 'game_studio_session_id'
  let id = localStorage.getItem(key)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(key, id)
  }
  return id
}

const client = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach session ID to every request
client.interceptors.request.use((config) => {
  config.headers['X-Session-ID'] = getSessionId()
  return config
})

export default client
export { getSessionId }
