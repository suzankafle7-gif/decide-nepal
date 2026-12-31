import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Order matters: layer declaration first, then Astryx base CSS, then app/Tailwind CSS.
import './layers.css'
import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import './index.css'
import App from './App.jsx'
import AstryxThemeProvider from './components/AstryxThemeProvider.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AstryxThemeProvider>
      <App />
    </AstryxThemeProvider>
  </StrictMode>,
)
