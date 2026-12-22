import { createRoot } from 'react-dom/client'
import { useState, useEffect, lazy, Suspense } from 'react'
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  LayoutGrid,
  Maximize,
  Minimize,
  Mouse,
  X,
  Gamepad2,
  ChevronDown,
} from 'lucide-react'
import { projects } from './projects'
import { audio, beep } from './sound'
import { Archive, CaseStudy, Profile, Contact, Film, number, usePopState } from './Pages'
import './style.css'

const World = lazy(() => import('./World'))
const Cabinet = lazy(() => import('./Arcade').then((mod) => ({ default: mod.Arcade })))
const total = projects.length
const to = (view: string) => {
  location.hash = view
}
const route = () => location.hash.slice(1) || 'studio'
function Header({ view }: { view: string }) {
  const active = view === 'project' || view === 'featured' ? 'work' : view === 'arcade' ? 'studio' : view
  return (
    <header className="topbar">
      <a className="brand" aria-label="Finn Tang — studio" href="#studio">
        <svg viewBox="0 0 56 34" fill="currentColor" aria-hidden="true">
          <path d="M9 1h22l-2 7H16l-1.4 5H27l-2 7H12.6L9 33H0zm25 0h22l-2 7h-7l-7 25h-9l7-25h-6z" />
        </svg>
      </a>
      <nav>
        {['Studio', 'Work', 'About', 'Contact'].map((label) => (
          <a
            key={label}
            href={'#' + label.toLowerCase()}
            aria-current={active === label.toLowerCase() ? 'page' : undefined}
          >
            {label}
            {label === 'Contact' && <ArrowUpRight size={14} strokeWidth={2.4} />}
          </a>
        ))}
      </nav>
      <a className="archive-link mono" href="#work" aria-label="All projects">
        <LayoutGrid size={16} />
        <span>All projects</span>
        <b>{total}</b>
      </a>
    </header>
  )
}

function Utilities({ home }: { home: boolean }) {
  const [sound, setSound] = useState(false),
    [max, setMax] = useState(false)
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const full = () => setMax(!!document.fullscreenElement)
    const timer = setInterval(() => setTime(new Date()), 1000)
    document.addEventListener('fullscreenchange', full)
    return () => {
      clearInterval(timer)
      document.removeEventListener('fullscreenchange', full)
    }
  }, [])
  return (
    <div className="utilities mono">
      {home && (
        <>
          <span className="time">
            <span className="status-dot" />
            Providence, RI{' '}
            <time>{time.toLocaleTimeString('en-GB', { timeZone: 'America/New_York' })}</time>
          </span>
          <a className="compact-game" href="#arcade">
            <Gamepad2 size={19} /> Play game
          </a>
          <a className="explore" href="#featured">
            <Mouse size={16} />
            <span className="scroll-prompt">Drag to rotate &nbsp; · &nbsp; Scroll to explore</span>
            <span className="tap-prompt">Explore</span>
            <ChevronDown size={14} />
          </a>
        </>
      )}
      <button className="sound" aria-pressed={sound} onClick={() => setSound(audio(!sound))}>
        <span className="wave" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
        Sound {sound ? 'on' : 'off'}
      </button>
      {document.fullscreenEnabled && (
        <button
          className="full"
          aria-label={max ? 'Exit fullscreen' : 'Fullscreen'}
          onClick={() =>
            void (max ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(
              () => {},
            )
          }
        >
          {max ? <Minimize size={18} /> : <Maximize size={18} />}
        </button>
      )}
    </div>
  )
}

function Studio({
  view,
  selection,
  select,
}: {
  view: string
  selection: number
  select: (i: number) => void
}) {
  const home = view === 'studio',
    reel = view === 'featured'
  const advance = (n: number) => select((selection + n + total) % total)
  useEffect(() => {
    let delta = 0
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || (!home && !reel)) return
      const now = performance.now()
      if (now - lastWheel < 650) {
        if (Math.abs(e.deltaY) > 6) lastWheel = Math.max(now - 430, lastWheel)
        return
      }
      delta += e.deltaY * (e.deltaMode === 1 ? 28 : 1)
      if (Math.abs(delta) < 55) return
      if (home && delta > 0) to('featured')
      if (reel) advance(delta > 0 ? 1 : -1)
      lastWheel = now
      delta = 0
    }
    function key(e: KeyboardEvent) {
      if (!reel) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        advance(e.key === 'ArrowRight' ? 1 : -1)
      }
    }
    window.addEventListener('wheel', wheel, { passive: true })
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
    }
  }, [view, selection])
  return (
    <section className="workstation">
      <h1 className="sr">Finn Tang — Game &amp; Industrial Designer</h1>
      {view !== 'arcade' && (
        <Suspense>
          <World view={view} selection={selection} select={select} />
        </Suspense>
      )}
      <a
        className="still-scene"
        aria-label="Explore selected work"
        href={home ? '#featured' : '#project/' + projects[selection].id}
      >
        {reel && (
          <span>
            <Film p={projects[selection]} play={false} />
          </span>
        )}
      </a>
    </section>
  )
}
let lastWheel = -1000

function Showcase({ selection, select }: { selection: number; select: (i: number) => void }) {
  const p = projects[selection]
  return (
    <section className="reel">
      <div className="reel-copy" key={p.id} aria-live="polite">
        <div className="overline mono">
          Project {number(selection + 1)} &nbsp; / &nbsp; {p.category}
        </div>
        <h1 data-name={p.id} className={p.title.length > 8 ? 'long' : ''}>
          {p.title}
        </h1>
        <p>{p.intro}</p>
        <a className="button" href={'#project/' + p.id}>
          View project <ArrowUpRight size={18} />
        </a>
      </div>
      <div className="switcher">
        <button
          className="circle"
          aria-label="Previous project"
          onClick={() => select((selection - 1 + total) % total)}
        >
          <ArrowLeft />
        </button>
        <div className="meter mono">
          {number(selection + 1)} <span>/ {total}</span>
        </div>
        <button
          className="circle"
          aria-label="Next project"
          onClick={() => select((selection + 1) % total)}
        >
          <ArrowRight />
        </button>
        <a className="textlink mono" href="#work">
          <LayoutGrid size={14} /> All projects
        </a>
      </div>
      <div className="tuner mono">
        {projects.map((item, i) => (
          <button
            key={item.id}
            aria-label={'Show ' + item.title}
            aria-current={selection === i}
            onClick={() => select(i)}
          >
            <i />
            <span>{number(i + 1)}</span>
            <em>{item.title}</em>
          </button>
        ))}
      </div>
    </section>
  )
}
function Game() {
  return (
    <section className="game-wrap">
      <div className="game-head">
        <span className="mono">Arcade / 01</span>
        <button className="textlink mono" onClick={() => to('studio')}>
          Exit game <X size={17} />
        </button>
      </div>
      <div className="cabinet">
        <Suspense fallback="Loading…">
          <Cabinet beep={beep} />
        </Suspense>
      </div>
      <div className="game-head">
        <span className="mono">Tap or press Space</span>
        <a href="#project/liftwell" className="textlink mono">
          About Liftwell <ArrowUpRight size={14} />
        </a>
      </div>
    </section>
  )
}
function App() {
  const [path, setPath] = useState(route)
  const [page, id] = path.split('/')
  const [selection, setSelection] = useState(0)
  const [returnTo, setReturn] = useState('work')
  const [back, setBack] = useState('studio')
  const [lightbox, setLightbox] = useState<number | null>(null)
  const project = projects.find((p) => p.id === id)
  const view =
    ['studio', 'featured', 'work', 'about', 'contact', 'arcade'].includes(page) ||
    (page === 'project' && project)
      ? page
      : 'studio'
  const room = ['studio', 'featured', 'arcade'].includes(view)
  const archive = usePopState()
  function select(i: number) {
    beep(320)
    setSelection(i)
  }
  useEffect(() => {
    document.title =
      (project
        ? project.title + ' — '
        : view === 'studio'
          ? ''
          : ({
              work: 'All projects',
              featured: 'Selected work',
              about: 'About',
              contact: 'Contact',
              arcade: 'Liftwell Ascent',
            }[view] ?? '') + ' — ') + 'Finn Tang'
    const change = () => {
      const dest = route()
      if (dest.startsWith('project/') && view !== 'project') setReturn(view)
      if (
        (dest === 'about' || dest === 'contact' || dest === 'work') &&
        (view === 'studio' || view === 'featured')
      )
        setBack(view)
      if (dest === 'featured' && project) setSelection(projects.indexOf(project))
      setLightbox(null)
      setPath(dest)
      beep(620)
      document.getElementById('stage')?.focus({ preventScroll: true })
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (lightbox !== null) setLightbox(null)
      else if (view === 'project') to(returnTo)
      else if (view === 'work' || view === 'about' || view === 'contact') to(back)
      else to('studio')
    }
    window.addEventListener('hashchange', change)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('hashchange', change)
      window.removeEventListener('keydown', key)
    }
  }, [path, view, returnTo, back, lightbox])
  return (
    <div className={'app mode-' + view}>
      <Header view={view} />
      <main id="stage" tabIndex={-1}>
        {room && <Studio view={view} selection={selection} select={select} />}
        {view === 'featured' && <Showcase selection={selection} select={select} />}
        {view === 'arcade' && <Game />}
        {view === 'work' && <Archive state={archive} back={back} />}
        {view === 'project' && project && (
          <CaseStudy
            key={project.id}
            p={project}
            back={returnTo}
            state={archive}
            lightbox={lightbox}
            show={setLightbox}
          />
        )}
        {view === 'about' && <Profile back={back} />}
        {view === 'contact' && <Contact back={back} />}
      </main>
      <div hidden={!room}>
        <Utilities home={view === 'studio'} />
      </div>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
