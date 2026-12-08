import React from 'react'
import { motion, useReducedMotion, useSpring } from 'framer-motion'

export default function InteractiveCard({ children, className, labelledBy }: {
  children: React.ReactNode
  className: string
  labelledBy: string
}) {
  const reduce = useReducedMotion()
  const ref = React.useRef<HTMLElement>(null)
  const rotateX = useSpring(0, { stiffness: 180, damping: 22 })
  const rotateY = useSpring(0, { stiffness: 180, damping: 22 })
  const lightX = useSpring(50, { stiffness: 130, damping: 24 })
  const lightY = useSpring(30, { stiffness: 130, damping: 24 })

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
    if (reduce || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
    rotateX.set((.5 - y) * 7)
    rotateY.set((x - .5) * 7)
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
      style={{ rotateX, rotateY, transformPerspective: 1100 }}
      onPointerMove={move}
      onPointerLeave={reset}
      onPointerCancel={reset}
      initial={reduce ? false : 'hidden'}
      whileInView="visible"
      viewport={{ once: true, amount: .12 }}
      variants={{
        hidden: { opacity: 0, y: 22, scale: .985 },
        visible: { opacity: 1, y: 0, scale: 1, transition: {
          duration: reduce ? 0 : .65,
          ease: [.22, 1, .36, 1],
          delay: reduce ? 0 : className === 'contact-card' ? .12 : className === 'experience-card' ? .06 : 0,
          staggerChildren: reduce ? 0 : .085,
          delayChildren: reduce ? 0 : .15,
        } },
      }}
    >
      {children}
    </motion.section>
  )
}
