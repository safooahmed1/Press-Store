import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../../shared/ui/primitives/Button.jsx'
import { Field } from '../../../shared/ui/primitives/Field.jsx'
import { CatalogImage } from '../shop/CatalogImage.jsx'
import { adminApi, cleanupMessage } from './admin-api.js'
import { CatalogLayout, Heading, QueryState, ErrorNotice } from './AdminCommon.jsx'
import { fileError, validText } from './admin-validation.js'

function Form({ kind, initial, api }) {
  const category = kind === 'categories'
  const singular = category ? 'category' : 'brand'
  const [name, setName] = useState(initial?.name ?? '')
  const [file, setFile] = useState(null)
  const [errors, setErrors] = useState({})
  const fileRef = useRef(null)
  const navigate = useNavigate()
  const client = useQueryClient()
  const mutation = useMutation({ retry: false, mutationFn: ({ body, files }) => initial ? api.update(kind, initial[category ? 'categoryId' : 'brandId'], body, files) : api.create(kind, body, files),
    onSuccess: (result) => { client.invalidateQueries({ queryKey: ['admin-catalog', kind] }); navigate(`/admin/${kind}`, { state: { notice: cleanupMessage(result) || `${category ? 'Category' : 'Brand'} saved.` } }) } })
  function submit(event) {
    event.preventDefault()
    const next = {}
    if (!validText(name, 255)) next.name = 'Enter a name of up to 255 characters.'
    if (category && !initial && !file) next.file = 'Choose a category image.'
    if (fileError(file)) next.file = fileError(file)
    setErrors(next)
    if (Object.keys(next).length) { if (next.name) document.getElementById('classification-name')?.focus(); else fileRef.current?.focus(); return }
    mutation.mutate({ body: { name: name.trim(), ...(initial ? { version: initial.version } : {}) }, files: file ? [file] : [] })
  }
  return <form noValidate onSubmit={submit} className="grid max-w-2xl gap-6"><Field id="classification-name" label="Name" required value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
    {category && <div className="grid gap-3">{initial?.imageUrl && <CatalogImage src={initial.imageUrl} alt="Current category image" className="h-32 w-32 object-cover" />}<label className="text-sm font-semibold" htmlFor="category-image">{initial ? 'Replace image (optional)' : 'Category image'}</label><input ref={fileRef} id="category-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} aria-invalid={!!errors.file} aria-describedby={errors.file ? 'category-image-error' : undefined} />{errors.file && <p id="category-image-error" role="alert" className="text-signal-red">{errors.file}</p>}</div>}
    <ErrorNotice error={mutation.error} onReload={() => window.location.reload()} /><div className="flex flex-wrap items-center gap-4"><Button type="submit" pending={mutation.isPending} pendingLabel="Saving">{initial ? 'Save changes' : `Add ${singular}`}</Button><Link to={`/admin/${kind}`} className="underline">Cancel</Link></div></form>
}

export function ClassificationForm({ kind, api = adminApi }) {
  const { id } = useParams()
  const label = kind === 'categories' ? 'category' : 'brand'
  const query = useQuery({ queryKey: ['admin-catalog', kind, id], queryFn: ({ signal }) => api.detail(kind, id, signal), enabled: Boolean(id), retry: false })
  return <CatalogLayout kind={kind} title={`${id ? 'Edit' : 'Add'} ${label}`}><Heading title={`${id ? 'Edit' : 'Add'} ${label}`} />{id ? <QueryState query={query} backTo={`/admin/${kind}`}>{query.data && <Form key={`${id}-${query.data.data.version}`} kind={kind} initial={query.data.data} api={api} />}</QueryState> : <Form kind={kind} api={api} />}</CatalogLayout>
}
