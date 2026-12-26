import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router-dom'
import { Button, Image } from '../../../shared/ui/primitives/index.js'
import { AdminLayout } from '../../../shared/ui/shell/admin/AdminLayout.jsx'
import { AsyncBoundary } from '../../../shared/ui/states/AsyncBoundary.jsx'
import { BannerForm, SlideForm } from './HomepageForms.jsx'
import { CuratedSelection, Pagination } from './CuratedSelection.jsx'
import { homepageAdminApi } from './homepage-admin-api.js'

const banners = [
  { key: 'banner1', placement: 'banner_1', label: 'Promotion Banner 1' },
  { key: 'banner2', placement: 'banner_2', label: 'Promotion Banner 2' },
]
const lists = [
  { key: 'bestSellerProductIds', kind: 'best-sellers', label: 'Best Sellers' },
  { key: 'newArrivalProductIds', kind: 'new-arrivals', label: 'New Arrivals' },
]
const messages = {
  HERO_ACTIVE_LIMIT: 'Keep between one and three active hero slides.',
  CURATED_LIMIT: 'Choose at most eight products.',
  PRODUCT_NOT_FOUND: 'A selected product is no longer in the catalog. Remove it, then save the list again.',
  VALIDATION_FAILED: 'Check the entered values and try again.',
  IMAGE_LIMIT_EXCEEDED: 'Choose one image for the slide.',
  INVALID_IMAGE: 'Choose a valid JPEG, PNG, or WebP image.',
  UNSUPPORTED_IMAGE_TYPE: 'Choose a valid JPEG, PNG, or WebP image.',
  ANIMATED_IMAGE_NOT_ALLOWED: 'Choose a still image.',
  IMAGE_TOO_LARGE: 'Choose a smaller image.',
  IMAGE_DIMENSIONS_EXCEEDED: 'Choose an image with smaller dimensions.',
}
const denied = (error) => error?.status === 401 || error?.status === 403

function EditorPanel({ heading, children }) {
  const title = useRef(null)
  useEffect(() => { title.current?.focus() }, [heading])
  return <div className="grid min-w-0 gap-5 border-s-4 border-signal-red bg-surface p-4 sm:p-6">
    <h3 ref={title} tabIndex={-1} className="text-lg font-bold wrap-anywhere">{heading}</h3>
    {children}
  </div>
}

function SectionHeading({ id, title, children }) {
  return <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
    <h2 id={id} className="font-display text-2xl font-extrabold tracking-tight">{title}</h2>
    {children}
  </div>
}

function Editors({ response, api, page, setPage, reload, onDenied }) {
  const { data, meta } = response
  const [editor, setEditor] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [needsReload, setNeedsReload] = useState(false)
  const request = useRef(false)
  const noticeElement = useRef(null)
  useEffect(() => { if (notice) noticeElement.current?.focus() }, [notice])

  function open(next) {
    setEditor(next)
    setNotice(null)
  }

  async function run(write, message) {
    if (request.current || needsReload) return
    request.current = true
    setBusy(true)
    setNotice(null)
    let confirmedMessage
    try {
      const result = await write()
      confirmedMessage = result?.cleanupPending ? message + ' Old image cleanup is pending.' : message
      setEditor(null)
      setNotice({ text: confirmedMessage })
      await reload()
    } catch (error) {
      if (denied(error)) onDenied(error)
      else if (confirmedMessage) {
        setNeedsReload(true)
        setNotice({ error: true, text: confirmedMessage + ' Reload the homepage data to see the latest values.' })
      } else if (error?.code === 'EDIT_CONFLICT' || error?.code === 'HERO_NOT_FOUND') {
        setNeedsReload(true)
        setNotice({ error: true, text: 'The saved content changed. Reload the latest values before editing again.' })
      } else if (messages[error?.code] || error?.status === 413 || error?.status === 415) {
        setNotice({ error: true, text: messages[error.code] ?? 'Check the image size and format and try again.' })
      } else {
        setNeedsReload(true)
        setNotice({ error: true, text: 'Could not confirm the change. Reload the latest values before trying again.' })
      }
    } finally {
      request.current = false
      setBusy(false)
    }
  }

  async function reloadLatest() {
    if (request.current) return
    request.current = true
    setBusy(true)
    try {
      await reload()
      setEditor(null)
      setNeedsReload(false)
      setNotice({ text: 'Latest homepage content loaded.' })
    } catch (error) {
      if (denied(error)) onDenied(error)
      else setNotice({ error: true, text: 'Could not reload homepage content. Try again.' })
    } finally {
      request.current = false
      setBusy(false)
    }
  }

  const locked = busy || needsReload
  const common = { api, run, busy, disabled: needsReload, onClose: () => open(null) }

  return <div className="grid gap-9">
    {notice && <div className="grid justify-items-start gap-3 border-s-4 border-signal-red bg-surface p-4">
      <p ref={noticeElement} tabIndex={-1} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>
      {needsReload && <Button variant="quiet" pending={busy} pendingLabel="Reloading…" onClick={reloadLatest}>
        {editor ? 'Reload latest and discard draft' : 'Reload latest homepage'}
      </Button>}
    </div>}
    <section aria-labelledby="homepage-slides" className="grid gap-4">
      <SectionHeading id="homepage-slides" title="Hero slides">
        <Button disabled={locked || !!editor} onClick={() => open({ type: 'slide' })}>Add slide</Button>
      </SectionHeading>
      <p className="text-sm text-muted">Keep one to three slides active. Lower display order appears first.</p>
      {data.heroSlides.length ? (
        <ul className="divide-y divide-line border-y border-line">
          {data.heroSlides.map((slide) => (
            <li key={slide.slideId} className="grid min-w-0 grid-cols-[4rem_minmax(0,1fr)] items-center gap-3 py-3 sm:grid-cols-[4rem_minmax(0,1fr)_auto]">
              <Image src={slide.imageUrl} alt={slide.title} aspectRatio="1" className="bg-surface" />
              <div className="min-w-0">
                <h3 className="font-bold wrap-anywhere">{slide.title}</h3>
                <p className="text-sm text-muted">{slide.isActive ? 'Active' : 'Inactive'} · Order {slide.displayOrder}</p>
              </div>
              <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">
                <Button variant="quiet" aria-label={`Edit ${slide.title}`} disabled={locked || !!editor} onClick={() => open({ type: 'slide', slide })}>Edit</Button>
                <Button variant="quiet" aria-label={`Delete ${slide.title}`} disabled={locked || !!editor} onClick={() => open({ type: 'delete', slide })}>Delete</Button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">{page === 1 ? 'Add your first active slide to publish the homepage.' : 'No slides on this page.'}</p>}
      <Pagination page={page} pages={Math.ceil(meta.total / meta.pageSize)} label="Hero slide pages" disabled={locked || !!editor}
        setPage={setPage} />
      {editor?.type === 'slide' && <EditorPanel heading={editor.slide ? 'Edit slide' : 'New hero slide'}>
        <SlideForm key={editor.slide?.slideId ?? 'new'} slide={editor.slide} {...common} />
      </EditorPanel>}
      {editor?.type === 'delete' && <EditorPanel heading="Delete slide?">
        <p className="wrap-anywhere">{editor.slide.title} will be removed from the homepage.</p>
        <div className="flex flex-wrap gap-3">
          <Button pending={busy} disabled={needsReload} onClick={() =>
            run(() => api.deleteSlide(editor.slide.slideId, editor.slide.version), 'Slide deleted.')}>Confirm deletion</Button>
          <Button variant="quiet" disabled={locked} onClick={common.onClose}>Cancel</Button>
        </div>
      </EditorPanel>}
    </section>
    <section aria-labelledby="homepage-banners" className="grid gap-4">
      <SectionHeading id="homepage-banners" title="Promotion banners" />
      <ul className="grid gap-3 sm:grid-cols-2">
        {banners.map((entry) => <li key={entry.key} className="grid min-w-0 justify-items-start gap-2 border border-line p-4">
          <h3 className="font-bold">{entry.label}</h3>
          <p className="text-sm text-muted wrap-anywhere">{data[entry.key]?.text ?? 'No banner configured.'}</p>
          {data[entry.key] && <p className="text-sm">{data[entry.key].isActive ? 'Active' : 'Inactive'}</p>}
          <Button variant="quiet" disabled={locked || !!editor} onClick={() => open({ type: 'banner', ...entry })}>Edit {entry.label}</Button>
        </li>)}
      </ul>
      {editor?.type === 'banner' && <EditorPanel heading={editor.label}>
        <BannerForm key={editor.key} banner={data[editor.key]} placement={editor.placement} {...common} />
      </EditorPanel>}
    </section>
    <section aria-labelledby="homepage-curated-products" className="grid gap-4">
      <SectionHeading id="homepage-curated-products" title="Curated products" />
      <ul className="grid gap-3 sm:grid-cols-2">
        {lists.map((entry) => <li key={entry.key} className="grid justify-items-start gap-2 border border-line p-4">
          <h3 className="font-bold">{entry.label}</h3>
          <p className="text-sm text-muted">{data.selections[entry.key].length} of 8 selected</p>
          <Button variant="quiet" disabled={locked || !!editor} onClick={() => open({ type: 'curation', ...entry })}>Edit {entry.label}</Button>
        </li>)}
      </ul>
      {editor?.type === 'curation' && <EditorPanel heading={editor.label}>
        <CuratedSelection key={editor.kind} kind={editor.kind} title={editor.label} savedIds={data.selections[editor.key]}
          version={data.selections.version} {...common} onDenied={onDenied} />
      </EditorPanel>}
    </section>
    <section aria-labelledby="homepage-categories" className="grid justify-items-start gap-3">
      <SectionHeading id="homepage-categories" title="Categories" />
      <p className="text-sm text-muted">The homepage displays categories from the catalog.</p>
      <Link className="inline-flex min-h-11 items-center font-semibold underline" to="/admin/categories">Manage catalog categories</Link>
    </section>
  </div>
}

export default function AdminHomepagePage({ api = homepageAdminApi }) {
  const { key } = useLocation()
  const [page, setPage] = useState(1)
  const [accessError, setAccessError] = useState(null)
  const query = useQuery({
    queryKey: ['homepage-admin', key, page],
    queryFn: ({ signal }) => api.load(page, signal),
    enabled: !accessError,
    retry: false,
    gcTime: 0,
  })
  const access = accessError ?? query.error
  function onDenied(error) {
    if (denied(error)) setAccessError(error)
  }

  return <AdminLayout title="Homepage">
    <h1 className="mb-7 font-display text-title font-extrabold tracking-tight">Homepage management</h1>
    {denied(access) ? (
      <div role="alert" className="grid justify-items-start gap-3 border-s-4 border-signal-red bg-surface p-4">
        <p>{access.status === 401 ? 'Sign in as an admin to manage the homepage.' : 'You do not have permission to manage the homepage.'}</p>
        {access.status === 401 && <Link to="/admin/login" className="inline-flex min-h-11 items-center font-semibold underline">Admin sign in</Link>}
      </div>
    ) : query.data ? (
      <Editors key={page} response={query.data} api={api} page={page} setPage={setPage}
        reload={() => query.refetch({ throwOnError: true })} onDenied={onDenied} />
    ) : (
      <AsyncBoundary status={query.isPending ? 'loading' : 'error'} errorMessage="Could not load homepage management."
        onRetry={() => query.refetch()} />
    )}
  </AdminLayout>
}
