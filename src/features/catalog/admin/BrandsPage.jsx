import { useLocation } from 'react-router-dom'
import { ResourceList } from './ResourceList.jsx'
import { ClassificationForm } from './ClassificationForm.jsx'
export default function BrandsPage(props) {
  const { pathname } = useLocation()
  return pathname.replace(/\/+$/, '') === '/admin/brands' ? <ResourceList kind="brands" {...props} /> : <ClassificationForm kind="brands" {...props} />
}
