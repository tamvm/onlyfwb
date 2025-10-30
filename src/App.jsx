import './App.css'
import Pages from "@/pages/index.jsx"
import Debug from "@/pages/Debug.jsx"
import { Toaster } from "@/components/ui/toaster"
import ErrorBoundary from "@/components/ErrorBoundary"
import AuthWrapper from "@/components/AuthWrapper"

function App() {
  const appMode = import.meta.env.VITE_APP_MODE || 'local';
  const debugMode = import.meta.env.VITE_DEBUG_MODE === 'true';

  // Show debug page only if explicitly enabled
  if (debugMode) {
    return (
      <ErrorBoundary>
        <Debug />
        <Toaster />
      </ErrorBoundary>
    );
  }

  return (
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
  )
}

export default App 