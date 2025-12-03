import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/auth'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { authApi } from './api/auth'
import LoginPage from './features/auth/components/LoginPage'
import Dashboard from './features/dashboard/components/Dashboard'
import SiteForm from './features/sites/components/SiteForm'
import SiteManagement from './features/sites/components/SiteManagement'
import { SettingsPage } from './features/settings/components/SettingsPage'
import WebBuilder from './features/builder/components/WebBuilder'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, accessToken, setAuth, logout } = useAuthStore()
  const queryClient = useQueryClient()

  // Verify token on mount
  const { isLoading, data, error } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => authApi.getMe(),
    enabled: !!accessToken && isAuthenticated,
    retry: false,
  })

  useEffect(() => {
    if (data) {
      setAuth(data.user, data.tenant, useAuthStore.getState().accessToken!, useAuthStore.getState().refreshToken!)
    }
  }, [data, setAuth])

  useEffect(() => {
    if (error) {
      // Clear queries and logout on error
      queryClient.clear()
      logout()
    }
  }, [error, queryClient, logout])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sites/new"
          element={
            <ProtectedRoute>
              <SiteForm mode="create" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sites/:id/edit"
          element={
            <ProtectedRoute>
              <SiteForm mode="edit" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sites/:id"
          element={
            <ProtectedRoute>
              <SiteManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/builder"
          element={
            <ProtectedRoute>
              <WebBuilder />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App

