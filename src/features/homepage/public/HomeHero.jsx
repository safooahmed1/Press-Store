import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import 'swiper/css'
import { Button } from '../../../shared/ui/primitives/Button.jsx'
import { Image } from '../../../shared/ui/primitives/Image.jsx'

const motionPreference = '(prefers-reduced-motion: reduce)'

export function HomeHero({ slides }) {
  const swiper = useRef(null)
  const [active, setActive] = useState(0)
  const multiple = slides.length > 1

  function move(direction) {
    const carousel = swiper.current
    if (!carousel || carousel.destroyed) return
    const speed = window.matchMedia?.(motionPreference).matches ? 0 : undefined
    if (direction === 'previous') carousel.slidePrev(speed)
    else carousel.slideNext(speed)
  }

  return (
    <section aria-label="Featured collections" aria-roledescription="carousel" className="min-w-0">
      <Swiper
        onSwiper={(instance) => { swiper.current = instance }}
        onSlideChange={(instance) => setActive(instance.activeIndex)}
        allowTouchMove={multiple}
        rewind={multiple}
      >
        {slides.map((slide, index) => (
          <SwiperSlide key={slide.slideId}>
            <div
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slides.length}`}
              inert={index !== active}
              aria-hidden={index !== active || undefined}
              className="grid min-w-0 bg-ink text-canvas md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
            >
              <div className="relative aspect-[4/3] min-w-0 md:aspect-auto md:min-h-[25rem] lg:min-h-[32rem]">
                <Image
                  src={slide.imageUrl}
                  alt={slide.title}
                  className="absolute inset-0 h-full w-full object-center"
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : undefined}
                />
              </div>
              <div className="grid content-center justify-items-start gap-5 px-5 py-8 md:px-8 lg:px-12">
                <h2 className="font-display text-title font-extrabold tracking-[-0.055em] wrap-anywhere">{slide.title}</h2>
                <p className="max-w-[36ch] text-base leading-relaxed wrap-anywhere">{slide.subtitle}</p>
                <Link className="inline-flex min-h-11 items-center bg-canvas px-5 py-2.5 text-sm font-bold text-ink no-underline hover:bg-surface wrap-anywhere" to={slide.buttonLink}>
                  {slide.buttonText}
                </Link>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
      {multiple && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3">
          <p className="min-w-0 text-sm text-muted" role="status" aria-atomic="true">
            Slide {active + 1} of {slides.length}<span className="sr-only">, {slides[active]?.title}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="quiet" aria-label="Previous slide" onClick={() => move('previous')}>Previous</Button>
            <Button variant="quiet" aria-label="Next slide" onClick={() => move('next')}>Next</Button>
          </div>
        </div>
      )}
    </section>
  )
}
