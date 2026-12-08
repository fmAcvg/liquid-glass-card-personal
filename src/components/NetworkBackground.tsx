import React from 'react'

// Each strand is a cubic curve: start, two handles, end (relative to viewport width).
const strands = [
  [-.12, .32, -.18, .16],
  [.27, .57, -.06, .37],
  [.42, .16, .78, .51],
  [.79, .53, 1.12, .82],
  [.96, 1.14, .62, 1.02],
]

export default function NetworkBackground() {
  const ref = React.useRef<HTMLCanvasElement>(null)

  React.useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const touch = window.matchMedia('(pointer: coarse)')
    let width = 0
    let height = 0
    let frame = 0
    let time = 0
    let previous = 0
    let pixelRatio = 0
    let pointer = { x: -1000, y: -1000, strength: 0 }
    let target = { x: -1000, y: -1000, strength: 0 }
    let ripples: { x: number; y: number; born: number }[] = []
    let dots: number[][] = []

    function point(t: number, index: number, animate: boolean) {
      const [a, b, c, d] = strands[index]
      const u = 1 - t
      let x = (u ** 3 * a + 3 * u ** 2 * t * b + 3 * u * t ** 2 * c + t ** 3 * d) * width
      let y = t * (height + 120) - 60
      if (animate) {
        x += Math.sin(t * Math.PI * 2 + time * .16 + index) * 7
        x += (pointer.x - width / 2) * .0005 * pointer.strength
        const dx = pointer.x - x
        const dy = pointer.y - y
        const influence = Math.max(0, 1 - Math.hypot(dx, dy) / 150) ** 2 * pointer.strength
        x -= dx * influence * .02
        y -= dy * influence * .02
        for (const ripple of ripples) {
          const age = time - ripple.born
          const distance = Math.hypot(x - ripple.x, y - ripple.y)
          const wave = Math.exp(-(((distance - age * 160) / 65) ** 2)) * Math.max(0, 1 - age / 2.4) * 1.5
          x += (x - ripple.x) / Math.max(distance, 1) * wave
          y += (y - ripple.y) / Math.max(distance, 1) * wave
        }
      }
      return { x, y }
    }

    function draw(now: number) {
      const animate = !motion.matches
      if (animate && touch.matches && previous && now - previous < 1000 / 30) {
        frame = requestAnimationFrame(draw)
        return
      }
      time += previous ? Math.min((now - previous) / 1000, .04) : 0
      previous = now
      pointer.x += (target.x - pointer.x) * .075
      pointer.y += (target.y - pointer.y) * .075
      pointer.strength += (target.strength - pointer.strength) * .06
      ripples = ripples.filter(ripple => time - ripple.born < 2.4)
      ctx!.clearRect(0, 0, width, height)
      const phases = strands.map((_, index) => animate ? (time / (30 + index * 3) + .16 + index * .19) % 1 : .16 + index * .16)
      const visibility = phases.map(phase => {
        if (!animate) return .8
        const edge = Math.min(1, phase / .14, (1 - phase) / .16)
        return edge * edge * (3 - 2 * edge)
      })

      // Sparse cross-links add structure without another particle layer.
      ctx!.lineWidth = .75
      for (const t of [.22, .53, .81]) {
        for (let index = 0; index < strands.length - 1; index++) {
          const a = point(t, index, animate)
          const b = point(t + .025, index + 1, animate)
          const distance = Math.hypot(a.x - b.x, a.y - b.y)
          if (distance < 45 || distance > 140) continue
          ctx!.globalAlpha = Math.min(visibility[index], visibility[index + 1])
          ctx!.strokeStyle = 'rgba(58,111,191,.10)'
          ctx!.beginPath()
          ctx!.moveTo(a.x, a.y)
          ctx!.lineTo(b.x, b.y)
          ctx!.stroke()
        }
      }

      for (let index = 0; index < strands.length; index++) {
        ctx!.globalAlpha = visibility[index]
        for (const t of dots[index]) {
          const p = point(t, index, animate)
          const proximity = animate ? Math.max(0, 1 - Math.hypot(pointer.x - p.x, pointer.y - p.y) / 150) * pointer.strength * .12 : 0
          const shimmer = animate ? (Math.sin(t * 18 - time * .65 + index) + 1) / 2 : .5
          ctx!.fillStyle = `rgba(73,121,192,${.12 + shimmer * .14 + proximity * .2})`
          ctx!.beginPath()
          ctx!.arc(p.x, p.y, 1.35 + proximity * 1.1, 0, Math.PI * 2)
          ctx!.fill()
        }
        // The bead and strand share a lifecycle; the reset occurs while both are invisible.
        {
          const t = phases[index]
          for (let tail = 5; tail >= 0; tail--) {
            const p = point((t - tail * .004 + 1) % 1, index, animate)
            ctx!.fillStyle = tail ? `rgba(62,115,195,${.14 - tail * .02})` : '#5d8dcc'
            ctx!.beginPath()
            ctx!.arc(p.x, p.y, tail ? 3 - tail * .3 : 4.3, 0, Math.PI * 2)
            ctx!.fill()
            if (!tail) {
              ctx!.strokeStyle = 'rgba(62,115,195,.18)'
              ctx!.lineWidth = 1
              ctx!.beginPath()
              ctx!.arc(p.x, p.y, 8, 0, Math.PI * 2)
              ctx!.stroke()
            }
          }
        }
      }
      ctx!.globalAlpha = 1
      if (animate) {
        for (const ripple of ripples) {
          const age = time - ripple.born
          ctx!.strokeStyle = `rgba(62,115,195,${.025 * (1 - age / 2.4)})`
          ctx!.lineWidth = 1
          ctx!.beginPath()
          ctx!.arc(ripple.x, ripple.y, Math.max(0, age * 160), 0, Math.PI * 2)
          ctx!.stroke()
        }
      }
      frame = animate && !document.hidden ? requestAnimationFrame(draw) : 0
    }

    function restart() {
      cancelAnimationFrame(frame)
      previous = 0
      if (!document.hidden) draw(performance.now())
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect()
      const nextWidth = Math.round(rect.width)
      const nextHeight = Math.round(rect.height)
      const ratio = Math.min(window.devicePixelRatio || 1, touch.matches ? 1.5 : 2)
      if (nextWidth === width && nextHeight === height && ratio === pixelRatio) return
      width = nextWidth
      height = nextHeight
      pixelRatio = ratio
      canvas!.width = Math.round(width * ratio)
      canvas!.height = Math.round(height * ratio)
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0)
      // Sample by distance so bends don't compress the dotted pattern.
      dots = strands.map((_, index) => {
        const samples = [0]
        let last = point(0, index, false)
        const steps = Math.ceil((width + height) / 3)
        for (let step = 1; step <= steps; step++) {
          const t = step / steps
          const p = point(t, index, false)
          if (Math.hypot(p.x - last.x, p.y - last.y) >= 11) {
            samples.push(t)
            last = p
          }
        }
        return samples
      })
      restart()
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || motion.matches) return
      target = { x: event.clientX, y: event.clientY, strength: 1 }
    }
    function leave() { target.strength = 0 }
    function press(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || motion.matches || event.button !== 0 || (event.target as Element).closest('a, button')) return
      ripples = [...ripples.slice(-3), { x: event.clientX, y: event.clientY, born: time }]
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', press, { passive: true })
    window.addEventListener('blur', leave)
    document.documentElement.addEventListener('pointerleave', leave)
    document.addEventListener('visibilitychange', restart)
    motion.addEventListener('change', restart)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', press)
      window.removeEventListener('blur', leave)
      document.documentElement.removeEventListener('pointerleave', leave)
      document.removeEventListener('visibilitychange', restart)
      motion.removeEventListener('change', restart)
    }
  }, [])

  return <div className="network-background" aria-hidden="true"><canvas ref={ref} /></div>
}
