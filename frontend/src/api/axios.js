import axios from 'axios'

// Browser requests use the same-origin Django session, not a token in web storage.
// The CSRF cookie is readable only so axios can echo it on unsafe requests.
const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  xsrfCookieName: 'csrftoken',
  xsrfHeaderName: 'X-CSRFToken',
})

export default api
