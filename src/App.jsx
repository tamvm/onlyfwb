import './App.css'
import Pages from "@/pages/index.jsx"
import Debug from "@/pages/Debug.jsx"
import { Toaster } from "@/components/ui/toaster"
import ErrorBoundary from "@/components/ErrorBoundary"
import AuthWrapper from "@/components/AuthWrapper"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

function App() {
  const appMode = import.meta.env.VITE_APP_MODE || 'local';
  const debugMode = import.meta.env.VITE_DEBUG_MODE === 'true';

  // Show debug page only if explicitly enabled
  if (debugMode) {
    return (
      <QueryClientProvider client={queryClient}>
        <ErrorBoundary>
          <Debug />
          <Toaster />
        </ErrorBoundary>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        {appMode === 'local' ? (
          <AuthWrapper>
            <Pages />
          </AuthWrapper>
        ) : (
          <Pages />
        )}
        <Toaster />
      </ErrorBoundary>
    </QueryClientProvider>
  )
}

export default App 