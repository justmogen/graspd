import { StrictMode } from 'react'

import { createRoot } from 'react-dom/client'

// Self-hosted Material Symbols Outlined (no Google CDN needed)
import 'material-symbols/outlined.css'

import App from './App'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
