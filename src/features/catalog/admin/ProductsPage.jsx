import { AdminCatalogAccess } from './AdminCatalogAccess.jsx'
import { ResourceList } from './ResourceList.jsx'
export default function ProductsPage({ api }) {
  return <AdminCatalogAccess api={api}>{(protectedApi) => <ResourceList kind="products" api={protectedApi} />}</AdminCatalogAccess>
}
