import React from 'react'
import { motion, useReducedMotion, useSpring } from 'framer-motion'

export default function InteractiveCard({ children, className, labelledBy, repeatOnScroll = false }: {
  children: React.ReactNode
  className: string
  labelledBy: string
  repeatOnScroll?: boolean
}) {
  const reduce = useReducedMotion()
  const [canHover, setCanHover] = React.useState(false)
  const ref = React.useRef<HTMLElement>(null)
  const rotateX = useSpring(0, { stiffness: 180, damping: 22 })
  const rotateY = useSpring(0, { stiffness: 180, damping: 22 })
  const lightX = useSpring(50, { stiffness: 130, damping: 24 })
  const lightY = useSpring(30, { stiffness: 130, damping: 24 })

  React.useEffect(() => {
    const media = window.matchMedia('(hover: hover) and (pointer: fine)')
    const update = () => setCanHover(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  React.useEffect(() => {
    const element = ref.current
    if (!element) return
    const stopX = lightX.on('change', value => element.style.setProperty('--glx', `${value}%`))
    const stopY = lightY.on('change', value => element.style.setProperty('--gly', `${value}%`))
    return () => { stopX(); stopY() }
  }, [lightX, lightY])

  React.useEffect(() => {
    if (reduce) {
      rotateX.jump(0)
      rotateY.jump(0)
    }
  }, [reduce, rotateX, rotateY])

  function move(event: React.PointerEvent<HTMLElement>) {
    if (reduce || !canHover || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
    rotateX.set((.5 - y) * 2.2)
    rotateY.set((x - .5) * 2.2)
    lightX.set(x * 100)
    lightY.set(y * 100)
  }

  function reset() {
    rotateX.set(0)
    rotateY.set(0)
    lightX.set(50)
    lightY.set(30)
  }

  return (
    <motion.section
      ref={ref}
      className={`glass ${className}`}
      aria-labelledby={labelledBy}
      style={{ rotateX, rotateY, transformPerspective: canHover ? 1100 : undefined }}
      onPointerMove={move}
      onPointerLeave={reset}
      onPointerCancel={reset}
      initial={reduce ? false : 'hidden'}
      animate={repeatOnScroll ? reduce ? 'visible' : 'hidden' : undefined}
      whileInView={repeatOnScroll && reduce ? undefined : 'visible'}
      viewport={{ once: !repeatOnScroll, amount: repeatOnScroll ? 'some' : .12 }}
      variants={{
        hidden: { opacity: 0, y: !canHover || className === 'profile-card' ? 0 : 6, scale: 1, transition: { duration: reduce ? 0 : .22 } },
        visible: { opacity: 1, y: 0, scale: 1, transition: {
          duration: reduce ? 0 : .55,
          ease: [.22, 1, .36, 1],
          delay: reduce ? 0 : className === 'contact-card' ? .12 : className === 'experience-card' ? .06 : 0,
          staggerChildren: reduce ? 0 : className === 'profile-card' ? .14 : .06,
          delayChildren: reduce ? 0 : .08,
        } },
      }}
    >
      {children}
    </motion.section>
  )
}
