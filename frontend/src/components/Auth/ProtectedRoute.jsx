function ProtectedRoute({ isAuthenticated, fallback, children }) {
  if (!isAuthenticated) return fallback
  return children
}

export default ProtectedRoute
