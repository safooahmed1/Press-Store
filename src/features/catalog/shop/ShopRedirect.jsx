import { Navigate, useLocation } from 'react-router-dom'

// A-021: the UI-owned navbar still points to /shop.
export default function ShopRedirect() {
  const { search, hash } = useLocation()
  return <Navigate to={{ pathname: '/products', search, hash }} replace />
}
