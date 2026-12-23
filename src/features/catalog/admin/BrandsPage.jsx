import { AdminCatalogAccess } from './AdminCatalogAccess.jsx'
import { useLocation } from 'react-router-dom'
import { ResourceList } from './ResourceList.jsx'
import { ClassificationForm } from './ClassificationForm.jsx'
export default function BrandsPage({ api }) {
  const { pathname } = useLocation()
  return (
    <AdminCatalogAccess api={api}>
      {(protectedApi) => pathname.replace(/\/+$/, '') === '/admin/brands' ? <ResourceList kind="brands" api={protectedApi} /> : <ClassificationForm kind="brands" api={protectedApi} />}
    </AdminCatalogAccess>
  )
}
