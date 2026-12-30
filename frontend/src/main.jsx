import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.jsx'
import { StoreProvider } from './store/StoreProvider.jsx'
import './index.css'

// Remove credentials persisted by earlier storefront builds.
try {
  for (const key of ['access', 'refresh', 'iz-auth']) localStorage.removeItem(key)
} catch { /* Storage may be unavailable in private browsing. */ }

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <StoreProvider><App /></StoreProvider>
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>
)
