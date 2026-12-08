import React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import InteractiveCard from './components/InteractiveCard/InteractiveCard'
import NetworkBackground from './components/NetworkBackground'
import content from './content.json'

export default function App() {
  const reduce = useReducedMotion()
  const entryMotion = {
    hidden: { opacity: 0, x: reduce ? 0 : 10 },
    visible: { opacity: 1, x: 0, transition: { duration: reduce ? 0 : .4 } },
  }
  return (
    <div className="personal-page">
      <NetworkBackground />
      <header className="page-header">
        <span className="demo-label"><span /> Local preview</span>
      </header>

      <main className="card-layout">
        <div className="profile-column">
        <InteractiveCard className="profile-card" labelledBy="profile-name">
          <img className="portrait" src="/avatar.jpeg" alt="Lars Höhn" width="176" height="176" />
          <div className="profile-heading">
            <h1 id="profile-name">Lars Höhn</h1>
            <p className="role">Dual study student at SAP</p>
          </div>
          <p className="profile-intro" lang="en">I’m interested in understanding complex systems and building things that make them work better.</p>
        </InteractiveCard>

          <InteractiveCard className="contact-card" labelledBy="contact-title">
            <div className="section-heading">
              <h2 id="contact-title">Contact</h2>
            </div>
            <div className="contact-links">
              <a href={content.contact.linkedin} target="_blank" rel="noreferrer">
                <span className="contact-icon linkedin-icon" aria-hidden="true">in</span>
                <span>LinkedIn</span><span className="link-arrow" aria-hidden="true">↗</span>
              </a>
              <a href={content.contact.github} target="_blank" rel="noreferrer">
                <span className="contact-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16" /></svg>
                </span>
                <span>GitHub</span><span className="link-arrow" aria-hidden="true">↗</span>
              </a>
              <a href={`mailto:${content.contact.email}`}>
                <span className="contact-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="5" width="18" height="14" rx="4" /><path d="m4 7 8 6 8-6" /></svg>
                </span>
                <span className="email-label">Work email<span className="email-address">{content.contact.email}</span></span><span className="link-arrow" aria-hidden="true">↗</span>
              </a>
            </div>
          </InteractiveCard>
        </div>
          <InteractiveCard className="experience-card" labelledBy="experience-title">
            <div className="section-heading">
              <h2 id="experience-title">Experience</h2>
            </div>
            <ol className="timeline">
              <motion.li variants={entryMotion}>
                <span className="timeline-dot current" />
                <div>
                  <p className="entry-date">Oct 2026 – present</p>
                  <h3>Semantic Search &amp; Knowledge Graphs</h3>
                  <p>SAP · AI Engineering · Practical Rotation 1</p>
                  <p className="entry-description">Improving semantic search for an AI agent using the Enterprise Knowledge Graph. Focus on embedding-based retrieval, search quality evaluation and benchmarking against BM25.</p>
                </div>
              </motion.li>
              <motion.li variants={entryMotion}>
                <span className="timeline-dot current" />
                <div>
                  <p className="entry-date">Sep 2026 – present</p>
                  <h3>STAR Student · B.Sc. Computer Science</h3>
                  <p>SAP · Dual study programme · Walldorf</p>
                </div>
              </motion.li>
              <motion.li variants={entryMotion}>
                <span className="timeline-dot" />
                <div>
                  <p className="entry-date">Jun – Aug 2026</p>
                  <h3>Career transition</h3>
                  <p>Career break</p>
                </div>
              </motion.li>
              <motion.li variants={entryMotion}>
                <span className="timeline-dot" />
                <div>
                  <p className="entry-date">Aug 2014 – Jun 2026</p>
                  <h3>Student</h3>
                  <p>Ernst-Abbe-Gymnasium · Eisenach</p>
                </div>
              </motion.li>
            </ol>
            <a className="profile-link" href={content.contact.linkedin} target="_blank" rel="noreferrer">View LinkedIn profile <span aria-hidden="true">↗</span></a>
          </InteractiveCard>
      </main>

      <footer className="page-footer">
        <span>Lars Höhn</span>
        <span>Local preview · Experience from LinkedIn</span>
      </footer>
    </div>
  )
}
