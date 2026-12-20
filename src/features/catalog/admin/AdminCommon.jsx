import { Link } from 'react-router-dom'
import { AdminLayout } from '../../../shared/ui/shell/admin/AdminLayout.jsx'
import { Button } from '../../../shared/ui/primitives/Button.jsx'

const nav = [
  { id: 'products', href: '/admin/products', label: 'Products' },
  { id: 'categories', href: '/admin/categories', label: 'Categories' },
  { id: 'brands', href: '/admin/brands', label: 'Brands' },
]

export function CatalogLayout({ kind, title, children }) {
  return <AdminLayout title={title} navItems={nav} currentItem={kind}><div className="grid gap-8">{children}</div></AdminLayout>
}

export function Heading({ title, description, action, href }) {
  return <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6"><div><h1 className="font-display text-title font-extrabold tracking-[-0.05em]">{title}</h1>{description && <p className="mt-3 max-w-prose text-muted">{description}</p>}</div>{action && <Link className="inline-flex min-h-11 items-center bg-signal-red px-5 py-3 text-sm font-semibold text-canvas hover:bg-ink" to={href}>{action}</Link>}</header>
}

export function QueryState({ query, children, backTo = '/admin/products' }) {
  if (query.isPending) return <p role="status" className="py-8 text-muted">Loading…</p>
  if (query.isError) {
    const code = query.error?.code
    if (code === 'AUTH_REQUIRED' || query.error?.status === 401) return <div role="alert" className="border-s-4 border-signal-red bg-surface p-5"><p>Sign in as an admin to continue.</p><a className="mt-3 inline-block underline" href="/admin/login">Admin sign in</a></div>
    if (code === 'FORBIDDEN' || query.error?.status === 403) return <p role="alert" className="border-s-4 border-signal-red bg-surface p-5">You do not have permission to access this page.</p>
    if (query.error?.status === 404 || /_NOT_FOUND$/.test(code ?? '')) return <div role="alert" className="border-s-4 border-signal-red bg-surface p-5">This item was not found. <Link className="underline" to={backTo}>Return to the list</Link></div>
    return <div role="alert" className="grid justify-items-start gap-3 border-s-4 border-signal-red bg-surface p-5"><p>Could not load this information.</p><Button variant="quiet" onClick={() => query.refetch()}>Try again</Button></div>
  }
  return children
}

const messages = {
  AUTH_REQUIRED: 'Your session has ended. Sign in as an admin and try again.',
  FORBIDDEN: 'You do not have permission to make this change.',
  EDIT_CONFLICT: 'This item changed since you opened it. Reload the latest version and reconcile your changes.',
  RESOURCE_IN_USE: 'This item is used by a product and cannot be deleted.',
  NAME_UNAVAILABLE: 'This name is already in use.',
  CURATION_LIMIT_EXCEEDED: 'Only eight products can have each merchandising flag. Remove another flag first.',
  DUPLICATE_VARIANT: 'Each color and size combination must be unique.',
  IMAGE_LIMIT_EXCEEDED: 'Check the number of images and keep a main image.',
  INVALID_IMAGE: 'This image is invalid.', UNSUPPORTED_IMAGE_TYPE: 'Use a matching JPEG, PNG, or WebP image.',
  ANIMATED_IMAGE_NOT_ALLOWED: 'Animated images are not allowed.', IMAGE_DIMENSIONS_EXCEEDED: 'This image is too large in dimensions.',
  IMAGE_TOO_LARGE: 'This image is too large.', PAYLOAD_TOO_LARGE: 'The upload is too large.',
  STORAGE_UNAVAILABLE: 'Image storage is unavailable. Check the item before trying again.',
  VALIDATION_FAILED: 'Check the fields and images before saving.',
}
export function ErrorNotice({ error, onReload }) {
  if (!error) return null
  return <div role="alert" className="grid justify-items-start gap-3 border-s-4 border-signal-red bg-surface p-5"><p>{messages[error.code] ?? 'The change could not be confirmed. Check the current item before trying again.'}</p>{error.code === 'EDIT_CONFLICT' && onReload && <Button variant="quiet" onClick={onReload}>Reload latest version</Button>}</div>
}

export function Pager({ meta, onPage }) {
  const pages = Math.ceil(meta.total / meta.pageSize)
  if (pages <= 1 && meta.page <= 1) return null
  return <nav aria-label="Catalog pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5"><Button variant="quiet" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>Previous</Button><span>Page {meta.page} of {Math.max(1, pages)}</span><Button variant="quiet" disabled={meta.page >= pages} onClick={() => onPage(meta.page + 1)}>Next</Button></nav>
}
