import { useLocation } from 'react-router-dom'
import { ResourceList } from './ResourceList.jsx'
import { ClassificationForm } from './ClassificationForm.jsx'
export default function CategoriesPage(props) {
  const { pathname } = useLocation()
  return pathname.replace(/\/+$/, '') === '/admin/categories' ? <ResourceList kind="categories" {...props} /> : <ClassificationForm kind="categories" {...props} />
}
