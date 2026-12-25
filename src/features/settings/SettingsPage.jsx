import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Button, Field } from '../../shared/ui/primitives/index.js'
import { AdminLayout } from '../../shared/ui/shell/admin/AdminLayout.jsx'
import { AsyncBoundary } from '../../shared/ui/states/index.js'
import { settingsApi } from './settings-api.js'

const groups = [
  { title: 'Store and contact', fields: [['storeName', 'Store name'], ['storePhone', 'Store phone', 'tel'], ['whatsappPhone', 'WhatsApp phone', 'tel']] },
  { title: 'Payment numbers', fields: [['walletEgNumber', 'Wallet EG number', 'tel'], ['instaPayNumber', 'InstaPay number', 'tel']] },
  { title: 'Social links', fields: [['facebook', 'Facebook', 'url'], ['instagram', 'Instagram', 'url'], ['tiktok', 'TikTok', 'url']] },
]
const fields = groups.flatMap(({ fields }) => fields)
const emptySettings = { version: 0, socialLinks: {} }
const settingsKey = ['settings', 'admin']
const denied = (error) => error?.status === 401 || error?.status === 403

function fieldValues(settings) {
  return Object.fromEntries(fields.map(([name, , type]) => [
    name, (type === 'url' ? settings.socialLinks?.[name] : settings[name]) ?? '',
  ]))
}

function validationErrors(values) {
  const errors = {}
  const name = values.storeName.trim()
  if (!name || !name.isWellFormed() || [...name].length > 255 || /[\p{Cc}]/u.test(name)) {
    errors.storeName = 'Enter a store name up to 255 characters without control characters.'
  }
  for (const [key, , type] of fields) {
    if (type === 'tel' && !/^(?:01|\+201)[0-9]{9}$/.test(values[key])) {
      errors[key] = 'Enter an Egyptian mobile number starting with 01 or +201.'
    }
    if (type === 'url' && values[key].trim()) {
      const url = URL.parse(values[key])
      if (!url || url.protocol !== 'https:' || url.username || url.password || url.port
        || ![key + '.com', 'www.' + key + '.com'].includes(url.hostname)
        || values[key].length > 2048 || url.href.length > 2048) {
        errors[key] = 'Enter a valid HTTPS link for this network.'
      }
    }
  }
  return errors
}

function SettingsForm({ initial, api, reload, onDenied }) {
  const [base, setBase] = useState(initial)
  const [edits, setEdits] = useState({})
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(null)
  const [needsReload, setNeedsReload] = useState(false)
  const form = useRef(null)
  const request = useRef(false)
  const savedValues = fieldValues(base)
  const values = { ...savedValues, ...edits }

  function focusError(next) {
    const name = Object.keys(next)[0]
    if (name) form.current?.elements.namedItem(name)?.focus()
  }

  async function save(event) {
    event.preventDefault()
    if (request.current || needsReload) return
    const next = validationErrors(values)
    setErrors(next)
    setNotice(null)
    if (Object.keys(next).length) {
      focusError(next)
      return
    }
    const { facebook, instagram, tiktok, ...settings } = values
    const socialLinks = Object.fromEntries(Object.entries({ facebook, instagram, tiktok }).filter(([, link]) => link.trim()))
    request.current = true
    setBusy('save')
    try {
      const updated = await api.save({ ...settings, socialLinks, version: base.version })
      setBase(updated)
      setEdits({})
      setNotice({ text: 'Settings saved.' })
    } catch (error) {
      if (denied(error)) {
        onDenied(error)
      } else if (error?.code === 'EDIT_CONFLICT') {
        setNeedsReload(true)
        setNotice({ error: true, text: 'Settings changed since you opened this page. Reload the latest values and review your edits.' })
      } else if (error?.code === 'VALIDATION_FAILED') {
        const nextErrors = Object.fromEntries(fields.flatMap(([key]) => {
          const messages = error.fieldErrors?.[key]
          return Array.isArray(messages) && typeof messages[0] === 'string' ? [[key, messages[0]]] : []
        }))
        setErrors(nextErrors)
        setNotice({ error: true, text: 'Check the settings fields and try again.' })
        focusError(nextErrors)
      } else {
        setNeedsReload(true)
        setNotice({ error: true, text: 'Could not confirm the save. Reload the latest settings before saving again.' })
      }
    } finally {
      request.current = false
      setBusy(null)
    }
  }

  async function reconcile() {
    if (request.current) return
    request.current = true
    setBusy('reload')
    try {
      const latest = await reload()
      setBase(latest)
      setNeedsReload(false)
      setNotice({ text: 'Latest settings loaded. Your edits are highlighted with the saved values for comparison.' })
    } catch (error) {
      if (denied(error)) onDenied(error)
      else if (base.version === 0 && error?.code === 'SETTINGS_UNAVAILABLE') {
        setNeedsReload(false)
        setNotice({ text: 'Settings are still unavailable. Review your entries before attempting the initial save again.' })
      } else setNotice({ error: true, text: 'Could not reload settings. Your edits are still here.' })
    } finally {
      request.current = false
      setBusy(null)
    }
  }

  return (
    <form ref={form} onSubmit={save} noValidate className="max-w-4xl space-y-7">
      {groups.map(({ title, fields }) => (
        <fieldset key={title} disabled={!!busy} className="min-w-0 border-t border-line pt-4">
          <legend className="pr-4 text-lg font-bold">{title}</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            {fields.map(([key, label, type]) => (
              <Field key={key} name={key} label={label} type={type ?? 'text'} required={type !== 'url'}
                dir={type ? 'ltr' : undefined} error={errors[key]} value={values[key]}
                hint={notice && !notice.error && Object.hasOwn(edits, key) && edits[key] !== savedValues[key]
                  ? 'Saved value: ' + (savedValues[key] || 'Empty') : undefined}
                onChange={(event) => {
                  const value = event.target.value
                  setEdits((previous) => {
                    const next = { ...previous }
                    if (value === savedValues[key]) delete next[key]
                    else next[key] = value
                    return next
                  })
                  setErrors((previous) => ({ ...previous, [key]: undefined }))
                }} />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="grid justify-items-start gap-3 border-t border-line pt-5">
        {notice && <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'text-signal-red' : 'text-ink'}>{notice.text}</p>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={needsReload || busy === 'reload'} pending={busy === 'save'} pendingLabel="Saving settings…">
            {base.version === 0 ? 'Create settings' : 'Save changes'}
          </Button>
          {needsReload && <Button variant="quiet" pending={busy === 'reload'} pendingLabel="Reloading…" onClick={reconcile}>Reload latest settings</Button>}
        </div>
      </div>
    </form>
  )
}

export default function SettingsPage({ api = settingsApi }) {
  const [setup, setSetup] = useState(false)
  const [accessError, setAccessError] = useState(null)
  const settings = useQuery({
    queryKey: settingsKey,
    queryFn: ({ signal }) => api.load(signal),
    retry: false,
    gcTime: 0,
    enabled: !accessError,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  })
  const error = accessError ?? settings.error
  const unavailable = error?.code === 'SETTINGS_UNAVAILABLE'
  let content

  if (denied(error)) {
    content = <div className="grid justify-items-start gap-3" role="alert">
      <p>{error.status === 401 ? 'Sign in as an admin to manage settings.' : 'You do not have permission to manage settings.'}</p>
      {error.status === 401 && <Link className="underline" to="/admin/login">Admin sign in</Link>}
    </div>
  } else if (!settings.isFetchedAfterMount && settings.isFetching && !setup) {
    content = <AsyncBoundary status="loading" />
  } else if (settings.data || setup) {
    content = <SettingsForm initial={settings.data ?? emptySettings} api={api} onDenied={setAccessError}
      reload={async () => {
        const response = await settings.refetch({ throwOnError: true })
        return response.data
      }} />
  } else {
    content = <div className="grid justify-items-start gap-4">
      <AsyncBoundary status="error" errorMessage="Store settings are currently unavailable." onRetry={() => settings.refetch()} />
      {unavailable && <Button variant="quiet" onClick={() => setSetup(true)}>Set up store settings</Button>}
    </div>
  }

  return <AdminLayout title="Settings">
    <h1 className="mb-7 font-display text-title font-black tracking-[-0.05em]">Store settings</h1>
    {content}
  </AdminLayout>
}
