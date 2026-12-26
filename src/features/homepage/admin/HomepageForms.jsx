import { useRef, useState } from 'react'
import { Button, Field } from '../../../shared/ui/primitives/index.js'
import { emptySlide, slideFields, validateSlide, validBannerText } from './homepage-admin-input.js'

export function FormActions({ label, busy, onClose }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Button type="submit" pending={busy} pendingLabel="Saving…">{label}</Button>
      <Button variant="quiet" onClick={onClose}>Cancel</Button>
    </div>
  )
}

function ActiveField({ checked, onChange }) {
  return <label className="flex min-h-11 items-center gap-3 font-semibold">
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    Active on the homepage
  </label>
}

export function SlideForm({ slide, api, run, busy, disabled, onClose }) {
  const [values, setValues] = useState(() => slide
    ? { ...Object.fromEntries(slideFields.map(({ name }) => [name, String(slide[name])])), isActive: slide.isActive }
    : emptySlide)
  const [image, setImage] = useState(null)
  const [errors, setErrors] = useState({})
  const form = useRef(null)

  function submit(event) {
    event.preventDefault()
    const next = validateSlide(values, image, !slide)
    setErrors(next)
    const first = Object.keys(next)[0]
    if (first) {
      form.current?.elements.namedItem(first)?.focus()
      return
    }
    const payload = {
      title: values.title.trim(), subtitle: values.subtitle.trim(), buttonText: values.buttonText.trim(),
      buttonLink: values.buttonLink, displayOrder: Number(values.displayOrder), isActive: values.isActive,
    }
    void run(slide ? () => api.updateSlide(slide.slideId, { ...payload, version: slide.version }, image)
      : () => api.createSlide(payload, image), slide ? 'Slide saved.' : 'Slide created.')
  }

  function change(name, value) {
    setValues((previous) => ({ ...previous, [name]: value }))
    setErrors((previous) => ({ ...previous, [name]: undefined }))
  }

  return (
    <form ref={form} noValidate onSubmit={submit} aria-label={slide ? 'Edit hero slide' : 'Add hero slide'}>
      <fieldset disabled={busy || disabled} className="grid min-w-0 gap-5">
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {slideFields.map(({ name, label, hint }) => (
            <Field key={name} name={name} label={label} hint={hint} error={errors[name]}
              as={name === 'subtitle' ? 'textarea' : 'input'} inputMode={name === 'displayOrder' ? 'numeric' : undefined}
              value={values[name]} required onChange={(event) => change(name, event.target.value)} />
          ))}
          <Field name="image" label={slide ? 'Replacement image' : 'Slide image'} type="file"
            accept="image/jpeg,image/png,image/webp" hint="JPEG, PNG, or WebP, up to 5 MiB."
            error={errors.image} required={!slide} onChange={(event) => {
              setImage(event.target.files[0] ?? null)
              setErrors((previous) => ({ ...previous, image: undefined }))
            }} />
        </div>
        <ActiveField checked={values.isActive} onChange={(value) => change('isActive', value)} />
        <FormActions busy={busy} label={slide ? 'Save slide' : 'Create slide'} onClose={onClose} />
      </fieldset>
    </form>
  )
}

export function BannerForm({ banner, placement, api, run, busy, disabled, onClose }) {
  const [text, setText] = useState(banner?.text ?? '')
  const [isActive, setActive] = useState(banner?.isActive ?? false)
  const [error, setError] = useState(null)
  const form = useRef(null)

  function submit(event) {
    event.preventDefault()
    if (!validBannerText(text)) {
      setError('Enter banner text up to 1,000 characters on one line.')
      form.current?.elements.namedItem('text')?.focus()
      return
    }
    void run(() => api.saveBanner(placement, { text: text.trim(), isActive, version: banner?.version ?? 0 }), 'Banner saved.')
  }

  return (
    <form ref={form} noValidate onSubmit={submit} aria-label="Edit promotion banner">
      <fieldset disabled={busy || disabled} className="grid min-w-0 gap-4">
        <Field name="text" label="Banner text" value={text} required error={error}
          onChange={(event) => { setText(event.target.value); setError(null) }} />
        <ActiveField checked={isActive} onChange={setActive} />
        <FormActions busy={busy} label="Save banner" onClose={onClose} />
      </fieldset>
    </form>
  )
}
