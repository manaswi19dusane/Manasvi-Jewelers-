import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function mountJourney(root: HTMLElement) {
  const context = gsap.context(() => {
    const desktop = matchMedia('(min-width: 900px)').matches
    if (desktop) {
      gsap.to('.camera', {
        yPercent: 10, scale: 1.055, ease: 'none',
        scrollTrigger: { trigger: '.vault', start: 'top top', end: 'bottom top', scrub: .55 }
      })
    }

    for (const section of root.querySelectorAll<HTMLElement>('[data-chapter]')) {
      if (section.getBoundingClientRect().top < innerHeight * .75) continue
      const sequence = gsap.timeline({
        scrollTrigger: {trigger: section, start: 'top 90%', once: true},
        defaults: {ease: 'power3.out', duration: .95},
      })
      const lines = section.querySelectorAll('[data-line],.section-title')
      const frames = section.querySelectorAll('[data-frame]')
      if (lines.length) sequence.from(lines, {opacity: 0, y: 23, stagger: .095}, 0)
      if (frames.length) sequence.from(frames, {
        clipPath: 'inset(12% 0 12% 0)', y: 22, opacity: .2, stagger: .065,
        clearProps: 'opacity,transform,clipPath',
      }, .06)
      if (!desktop) continue
      for (const photo of section.querySelectorAll('[data-depth]')) {
        gsap.fromTo(photo, {yPercent: -4}, {
          yPercent: 4, ease: 'none',
          scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: .6 }
        })
      }
    }
  }, root)
  return () => context.revert()
}
