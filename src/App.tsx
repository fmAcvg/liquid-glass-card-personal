import React from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import InteractiveCard from './components/InteractiveCard/InteractiveCard'
import NetworkBackground from './components/NetworkBackground'
import AnimatedText from './components/AnimatedText'
import content from './content.json'
import positions from './data/linkedin-positions.json'
import { formatDescription } from './lib/description'
import { careerFromSnapshot, type Role } from './lib/linkedin'

const scrollRevealQuery = '(max-width: 999px), (pointer: coarse) and (max-width: 1000px)'
// Fresh POSITIONS snapshot embedded per request by netlify/edge-functions/linkedin.ts;
// the bundled file (scripts/fetch-linkedin.mjs) is the fallback when LinkedIn is unreachable.
function liveStations() {
  try {
    const embedded = document.getElementById('linkedin-positions')?.textContent
    const stations = embedded ? careerFromSnapshot(JSON.parse(embedded)) : []
    if (stations.length) return stations
  } catch { /* malformed embed: use bundled data */ }
  return careerFromSnapshot(positions)
}
const stations = liveStations()
const roleDetails = new Map(stations.flatMap(station => station.roles).map(role => {
  const description = formatDescription(role.description)
  return [role.id, { description, canExpand: description.expandable }]
}))

export default function App() {
  const reduce = useReducedMotion()
  const [openRole, setOpenRole] = React.useState<string | null>(null)
  const visibleStations = openRole ? stations.filter(station => station.roles.some(role => role.id === openRole)) : stations
  const hasOpenedDetails = React.useRef(false)
  const experienceScroll = React.useRef<HTMLDivElement>(null)
  const [scrollReveal, setScrollReveal] = React.useState(() => window.matchMedia(scrollRevealQuery).matches)
  React.useEffect(() => {
    const media = window.matchMedia(scrollRevealQuery)
    const update = () => setScrollReveal(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const stationScroll = scrollReveal ? {
    inherit: false,
    initial: reduce ? false as const : 'hidden' as const,
    animate: reduce ? 'visible' as const : 'hidden' as const,
    whileInView: reduce ? undefined : 'visible' as const,
    viewport: { once: false, amount: 'some' as const },
  } : {}
  // Remounted history cannot rely on the list's already-completed entrance animation.
  const pastStationProps = !scrollReveal && hasOpenedDetails.current ? {
    inherit: false,
    initial: reduce ? false as const : 'hidden' as const,
    animate: 'visible' as const,
  } : stationScroll
  function toggleRole(id: string) {
    hasOpenedDetails.current = true
    experienceScroll.current?.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
    // Collapsing on a phone removes a long block; keep the card in view instead of stranding the reader below it.
    if (scrollReveal && openRole) {
      experienceScroll.current?.closest('.experience-card')?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
    }
    setOpenRole(current => current === id ? null : id)
  }
  const entryMotion = {
    hidden: { opacity: 0, x: reduce ? 0 : 4, transition: { duration: reduce ? 0 : .22 } },
    visible: { opacity: 1, x: 0, transition: { duration: reduce ? 0 : .4, staggerChildren: reduce ? 0 : .055 } },
  }
  const timelineMotion = {
    hidden: {},
    visible: { transition: {
      staggerChildren: reduce ? 0 : .18,
      delayChildren: reduce ? 0 : .08,
    } },
  }
  const popMotion = {
    hidden: { opacity: 0, y: reduce ? 0 : 3, scale: 1 },
    visible: { opacity: 1, y: 0, scale: 1, transition: {
      duration: reduce ? 0 : .5,
      ease: [.22, 1, .36, 1] as const,
      staggerChildren: reduce ? 0 : .055,
    } },
  }
  const profileMotion = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: {
      duration: reduce ? 0 : .7,
      ease: [.22, 1, .36, 1] as const,
    } },
  }
  const textMotion = {
    hidden: { opacity: 0, transition: { duration: reduce ? 0 : .18 } },
    visible: { opacity: 1, transition: { duration: reduce ? 0 : .4 } },
  }
  const textProps = {
    scroll: scrollReveal,
    reduceMotion: !!reduce,
    variants: textMotion,
  }
  // Each detail line fades on its own; the capped delay keeps re-entry on scroll quick.
  const revealMotion = {
    hidden: { opacity: 0, y: reduce ? 0 : 6, transition: { duration: reduce ? 0 : .18 } },
    visible: (index: number) => ({ opacity: 1, y: 0, transition: {
      duration: reduce ? 0 : .45,
      ease: [.22, 1, .36, 1] as const,
      delay: reduce ? 0 : .08 + Math.min(index, 8) * .05,
    } }),
  }
  let revealIndex = 0
  const revealProps = () => ({ scroll: true, reduceMotion: !!reduce, variants: revealMotion, custom: revealIndex++ })
  // plain: the station heading already shows title and dates (single-role employer).
  function renderRole(role: Role, plain: boolean) {
    const { description, canExpand } = roleDetails.get(role.id)!
    const open = openRole === role.id
    const showFull = open || (!canExpand && description.blocks.length > 0)
    if (plain && !description.blocks.length) return null
    const detailsId = `details-${role.id}`
    return (
      <div key={role.id} className={['rotation', plain && 'is-plain', canExpand && 'is-clickable'].filter(Boolean).join(' ')} onClick={event => {
        // The button handles its own click; selecting text should not toggle.
        if (canExpand && !(event.target as Element).closest('button, a') && !window.getSelection()?.toString()) toggleRole(role.id)
      }}>
        {!plain && <>
          <AnimatedText as="p" {...textProps} className="rotation-title">{role.title}</AnimatedText>
          {role.location && <AnimatedText as="p" {...textProps} className="entry-context">{role.location}</AnimatedText>}
          <AnimatedText as="p" {...textProps} className="entry-date">{role.range}</AnimatedText>
        </>}
        {/* Swap in one frame: an exit gap would shrink the page and make phones jump. */}
        {showFull ? <div id={detailsId} className="rotation-more">
          <div className="description-blocks">
            {description.blocks.map((block, blockIndex) => {
              if (block.kind === 'paragraph') return <p key={blockIndex} className="entry-description">{block.text.split('\n').map((line, lineIndex) => <AnimatedText key={lineIndex} as="span" {...revealProps()} className="description-line">{line}</AnimatedText>)}</p>
              const List = block.ordered ? 'ol' : 'ul'
              return <List key={blockIndex} className="rotation-details">{block.items.map((item, itemIndex) => <AnimatedText key={itemIndex} as="li" {...revealProps()} value={item.value} className="entry-description">{item.text}</AnimatedText>)}</List>
            })}
          </div>
        </div> : description.preview ? <AnimatedText as="p" {...textProps} className="entry-description rotation-preview" initial={hasOpenedDetails.current ? 'hidden' : undefined} animate={!scrollReveal && hasOpenedDetails.current ? 'visible' : undefined}>{description.preview}</AnimatedText> : null}
        {canExpand && <AnimatedText as="button" {...textProps} className="details-toggle" aria-expanded={open} aria-controls={open ? detailsId : undefined} onClick={() => toggleRole(role.id)}>
          {open ? 'Show less' : 'Show more'}
          <span aria-hidden="true" className={open ? 'details-chevron is-open' : 'details-chevron'}>⌄</span>
        </AnimatedText>}
      </div>
    )
  }
  return (
    <>
      <NetworkBackground />
    <div className="personal-page">

      <main className="card-layout">
        <div className="profile-column">
        <InteractiveCard className="profile-card" labelledBy="profile-name">
          <div className="profile-banner" aria-hidden="true" />
          <motion.div variants={profileMotion} className="portrait-reveal">
            <img className="portrait" src="/avatar.jpeg" alt="Lars Höhn" width="176" height="176" />
          </motion.div>
          <div className="profile-heading">
            <AnimatedText as="h1" {...textProps} variants={profileMotion} id="profile-name">
              Lars Höhn
            </AnimatedText>
            <AnimatedText as="p" {...textProps} variants={profileMotion} className="role">Dual study student at SAP</AnimatedText>
           </div>
         </InteractiveCard>

          <InteractiveCard className="contact-card" labelledBy="contact-title">
            <div className="section-heading">
              <AnimatedText as="h2" {...textProps} id="contact-title">Contact</AnimatedText>
            </div>
            <div className="contact-links">
              <motion.a variants={popMotion} href={content.contact.linkedin} target="_blank" rel="noreferrer">
                <span className="contact-icon linkedin-icon" aria-hidden="true">in</span>
                <AnimatedText as="span" {...textProps}>LinkedIn</AnimatedText><span className="link-arrow" aria-hidden="true">↗</span>
              </motion.a>
              <motion.a variants={popMotion} href={content.contact.github} target="_blank" rel="noreferrer">
                <span className="contact-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16" /></svg>
                </span>
                <AnimatedText as="span" {...textProps}>GitHub</AnimatedText><span className="link-arrow" aria-hidden="true">↗</span>
              </motion.a>
              <motion.a variants={popMotion} href={`mailto:${content.contact.email}`}>
                <span className="contact-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="5" width="18" height="14" rx="4" /><path d="m4 7 8 6 8-6" /></svg>
                </span>
                <span className="email-label"><AnimatedText as="span" {...textProps}>Work email</AnimatedText><AnimatedText as="span" {...textProps} className="email-address">{content.contact.email}</AnimatedText></span><span className="link-arrow" aria-hidden="true">↗</span>
              </motion.a>
            </div>
          </InteractiveCard>
        </div>
          <InteractiveCard className="experience-card" labelledBy="experience-title" repeatOnScroll={scrollReveal}>
           <div className="section-heading">
              <AnimatedText as="h2" {...textProps} id="experience-title">Experience</AnimatedText>
            </div>
            <div ref={experienceScroll} className="experience-scroll" tabIndex={scrollReveal ? undefined : 0} role="region" aria-label="Experience details">
            <motion.ol key={scrollReveal ? 'scroll' : 'sequence'} variants={scrollReveal ? undefined : timelineMotion} className="timeline">
              <AnimatePresence mode="popLayout">
              {visibleStations.map(station => <motion.li key={station.id} {...pastStationProps} variants={entryMotion} className={[station.current ? '' : 'past-station', station.roles.some(role => role.id === openRole) ? 'is-expanded' : ''].join(' ').trim() || undefined} exit={{ opacity: 0, y: reduce ? 0 : -4, transition: { duration: reduce ? 0 : .18 } }}>
                <span className={station.current ? 'timeline-dot current' : 'timeline-dot'} />
                <div>
                  {station.roles.length > 1 ? <>
                    <AnimatedText as="h3" {...textProps} className="company-title">{station.company}</AnimatedText>
                    <AnimatedText as="p" {...textProps} className="entry-date">{station.range}</AnimatedText>
                    {station.roles.map(role => renderRole(role, false))}
                  </> : <>
                    <AnimatedText as="h3" {...textProps} className={station.current ? 'company-title' : undefined}>{station.roles[0].title}</AnimatedText>
                    {(station.company || station.roles[0].location) && <AnimatedText as="p" {...textProps}>{[station.company, station.roles[0].location].filter(Boolean).join(' · ')}</AnimatedText>}
                    <AnimatedText as="p" {...textProps} className="entry-date">{station.roles[0].range}</AnimatedText>
                    {renderRole(station.roles[0], true)}
                  </>}
                </div>
              </motion.li>)}
              </AnimatePresence>
            </motion.ol>
            {stations.length === 0 && <AnimatedText as="p" {...textProps} className="entry-description">Career details are currently unavailable.</AnimatedText>}
            {!openRole && <AnimatedText as="a" {...textProps} animate={!scrollReveal && hasOpenedDetails.current ? 'visible' : undefined} className="profile-link" href={content.contact.linkedin} target="_blank" rel="noreferrer">View LinkedIn profile <span aria-hidden="true">↗</span></AnimatedText>}
            </div>
          </InteractiveCard>
      </main>

      <footer className="page-footer">
        <AnimatedText as="span" {...textProps} scroll>Lars Höhn</AnimatedText>
      </footer>
    </div>
    </>
  )
}
