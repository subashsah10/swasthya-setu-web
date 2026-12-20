import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './context/AuthContext.jsx'
import { DemoProvider } from './context/DemoProvider.jsx'
import './styles/tokens.css'
import './styles/shell.css'
import './index.css'
import 'leaflet/dist/leaflet.css'
import App from './App.jsx'
import { ToastProvider } from './ui/Toast.jsx'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: (failureCount, error) => error?.status !== 401 && failureCount < 2,
      retryDelay: (attempt) => Math.min(1_000 * (2 ** attempt), 30_000),
      refetchOnWindowFocus: true,
    },
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <DemoProvider>
          <ToastProvider>
            <AuthProvider>
              <App />
            </AuthProvider>
          </ToastProvider>
        </DemoProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
