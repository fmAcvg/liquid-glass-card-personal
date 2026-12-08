import React from 'react'
import { motion, useInView, type MotionProps } from 'framer-motion'

const tags = { h1: motion.h1, h2: motion.h2, h3: motion.h3, p: motion.p, span: motion.span, li: motion.li, a: motion.a, button: motion.button }

type Props = Omit<React.HTMLAttributes<HTMLElement>, keyof MotionProps> & MotionProps & {
  as: keyof typeof tags
  scroll: boolean
  reduceMotion: boolean
  href?: string
  target?: string
  rel?: string
  type?: 'button'
  value?: number
}

export default function AnimatedText({ as, scroll, reduceMotion, initial, animate, ...props }: Props) {
  const ref = React.useRef<HTMLElement | null>(null)
  const visible = useInView(ref, { amount: 'some' })
  const Tag = tags[as]
  return (
    <Tag
      {...props}
      ref={(element: HTMLElement | null) => { ref.current = element }}
      data-animate-text="true"
      inherit={!scroll}
      initial={scroll ? reduceMotion ? false : 'hidden' : initial}
      animate={scroll ? reduceMotion || visible ? 'visible' : 'hidden' : animate}
    />
  )
}
