import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { LanguageProvider, loadLanguage, preferredLanguage } from './i18n/LanguageContext'
import './index.css'

loadLanguage(preferredLanguage()).then(initial => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <LanguageProvider initial={initial}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </LanguageProvider>
    </StrictMode>,
  )
})
