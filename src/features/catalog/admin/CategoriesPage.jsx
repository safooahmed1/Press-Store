import { AdminCatalogAccess } from './AdminCatalogAccess.jsx'
import { useLocation } from 'react-router-dom'
import { ResourceList } from './ResourceList.jsx'
import { ClassificationForm } from './ClassificationForm.jsx'
export default function CategoriesPage({ api }) {
  const { pathname } = useLocation()
  return (
    <AdminCatalogAccess api={api}>
      {(protectedApi) => pathname.replace(/\/+$/, '') === '/admin/categories' ? <ResourceList kind="categories" api={protectedApi} /> : <ClassificationForm kind="categories" api={protectedApi} />}
    </AdminCatalogAccess>
  )
}
