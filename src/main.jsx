import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { AppProvider } from './context/AppContext.jsx'
import { AppearanceProvider } from './context/AppearanceContext.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AppProvider>
        <AppearanceProvider>
          <App />
        </AppearanceProvider>
      </AppProvider>
    </ErrorBoundary>
  </React.StrictMode>,
)

