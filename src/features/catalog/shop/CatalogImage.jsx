import { Image } from '../../../shared/ui/primitives/Image.jsx'

function safeImagePath(src) {
  return typeof src === 'string' && src.startsWith('/') && !src.startsWith('//') && !src.includes('\\')
    && ![...src].some((character) => character.codePointAt(0) < 32 || character.codePointAt(0) === 127) ? src : null
}

export function CatalogImage({ src, alt, className = '', ...props }) {
  const safe = safeImagePath(src)
  if (!safe) {
    return <span className={`grid aspect-[4/5] place-items-center bg-surface text-sm text-muted ${className}`} role="img" aria-label={alt}>Image unavailable</span>
  }
  return <Image src={safe} alt={alt} className={className} {...props} />
}
