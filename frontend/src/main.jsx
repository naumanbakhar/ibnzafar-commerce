import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.jsx'
import { StoreProvider } from './store/StoreProvider.jsx'
import './index.css'

try {
  const token = localStorage.getItem('access')
  if (token) {
    const parts = token.split('.')
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
      if (payload.exp && Date.now() >= payload.exp * 1000) {
        console.log('[startup] Clearing expired token')
        localStorage.removeItem('access')
        localStorage.removeItem('refresh')
      }
    }
  }
} catch (e) {
  localStorage.removeItem('access')
  localStorage.removeItem('refresh')
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <StoreProvider><App /></StoreProvider>
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>
)
