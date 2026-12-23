import { createRoot } from 'react-dom/client'
import { useState, useRef, useLayoutEffect, useEffect, lazy, Suspense } from 'react'
import {
  ArrowUpRight,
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
import { clips, clipUrl, poster } from './media'
import { audio, cue } from './sound'
import { Profile } from './Profile'
import { Archive, CaseStudy, Contact, Film, number, usePopState } from './Pages'
import './style.css'
import './console.css'

const World = lazy(() => import('./World'))
const Cabinet = lazy(() => import('./Arcade').then((mod) => ({ default: mod.Arcade })))
const total = projects.length
const compact = matchMedia('(max-width:960px) and (orientation:portrait)')
const to = (view: string) => {
  location.hash = view
}
const route = () => location.hash.slice(1) || 'studio'
function Header({ view }: { view: string }) {
  const active =
    view === 'project' || view === 'featured' ? 'work' : view === 'arcade' ? 'studio' : view
  return (
    <header
      className="topbar"
      onClick={(e) => {
        if ((e.target as Element).closest('[href="#studio"]'))
          document.getElementById('stage')?.scrollTo(0, 0)
      }}
    >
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
  useEffect(() => {
    const full = () => setMax(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', full)
    return () => {
      document.removeEventListener('fullscreenchange', full)
    }
  }, [])
  return (
    <div className="utilities mono">
      {home && (
        <>
          <a className="compact-game" href="#arcade">
            <Gamepad2 size={19} /> Arcade
          </a>
          <a
            className="explore"
            href="#featured"
            onClick={(e) => {
              if (compact.matches) {
                e.preventDefault()
                document.querySelector('.stream')?.scrollIntoView({
                  behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'instant'
                    : 'smooth',
                })
              }
            }}
          >
            <Mouse size={16} />
            <span className="scroll-prompt">Drag to rotate &nbsp; · &nbsp; Scroll to explore</span>
            <span className="tap-prompt">Projects</span>
            <ChevronDown size={14} />
          </a>
        </>
      )}
      <button
        className="sound"
        title={sound ? 'Mute sound' : 'Enable sound'}
        aria-pressed={sound}
        onClick={() => setSound(audio(!sound))}
      >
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
  tuner,
}: {
  view: string
  selection: number
  select: (i: number) => void
  tuner: React.RefObject<((i: number) => void) | null>
}) {
  const [fallback, setFallback] = useState(false)
  const id = projects[selection].id
  const home = view === 'studio',
    reel = view === 'featured'
  const advance = (n: number) => select((selection + n + total) % total)
  useEffect(() => {
    let delta = 0
    function wheel(e: WheelEvent) {
      if (
        (compact.matches && home) ||
        e.ctrlKey ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ||
        (!home && !reel)
      )
        return
      const now = performance.now()
      if (now - lastWheel < 650) {
        if (Math.abs(e.deltaY) > 6) lastWheel = Math.max(now - 430, lastWheel)
        return
      }
      delta += e.deltaY * (e.deltaMode === 1 ? 28 : 1)
      if (Math.abs(delta) < 55) return
      if (home && delta > 0) to('featured')
      if (reel && selection === 0 && delta < 0) to('studio')
      else if (reel) advance(delta > 0 ? 1 : -1)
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
      <Suspense>
        <World
          onFallback={setFallback}
          view={view}
          selection={selection}
          select={select}
          tuner={tuner}
        />
      </Suspense>
      {fallback && reel && clips.includes(id) ? (
        <div className="still-scene">
          <span>
            <video
              controls
              muted
              playsInline
              loop
              preload="metadata"
              poster={poster(id)}
              src={clipUrl(id)}
              aria-label={projects[selection].title + ' preview'}
            />
          </span>
        </div>
      ) : (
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
      )}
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
          {number(selection + 1)} <span>/ {total}</span>
          <i /> {p.category}
        </div>
        <h1 data-name={p.id} className={p.title.length > 8 ? 'long' : ''}>
          {p.title}
        </h1>
        <p>{p.intro}</p>
        <div className="reel-actions">
          <a className="button" href={'#project/' + p.id}>
            View project <ArrowUpRight size={18} />
          </a>
          <a href="#studio" className="studio-return">
            <ArrowLeft size={17} /> Back to Studio
          </a>
        </div>
      </div>
      <div className="tuner mono">
        {projects.map((item, i) => (
          <button
            key={item.id}
            aria-label={'Show ' + item.title}
            aria-current={selection === i}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse' && selection !== i) cue('hover')
            }}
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
        <span className="mono">FT Arcade</span>
        <button className="textlink mono" onClick={() => to('studio')}>
          Exit game <X size={17} />
        </button>
      </div>
      <div className="cabinet">
        <Suspense fallback="Loading…">
          <Cabinet beep={cue} />
        </Suspense>
      </div>
      <div className="game-head">
        <span className="mono">Esc &nbsp; / &nbsp; Back</span>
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
  const tuner = useRef<((i: number) => void) | null>(null)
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
  useLayoutEffect(() => {
    const boot = document.getElementById('boot')
    if (!boot) return
    const finish = () => {
      if (boot.isConnected) {
        boot.querySelector('#post')!.textContent = 'READY'
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
        if (reduced) return boot.remove()
        setTimeout(
          () => {
            boot.classList.add('done')
            setTimeout(() => boot.remove(), 400)
          },
          Math.max(0, 980 - performance.now()),
        )
      }
    }
    const skip = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') boot.remove()
    }
    window.addEventListener('keydown', skip)
    window.addEventListener('studio-ready', finish, { once: true })
    return () => {
      window.removeEventListener('keydown', skip)
      window.removeEventListener('studio-ready', finish)
    }
  }, [])
  const archive = usePopState()
  const feed = usePopState()
  const [phone, setPhone] = useState(compact.matches)
  const scrolling = phone && view === 'studio'
  useEffect(() => {
    const change = () => setPhone(compact.matches)
    compact.addEventListener('change', change)
    return () => compact.removeEventListener('change', change)
  }, [])
  useLayoutEffect(() => {
    const stage = document.getElementById('stage')!
    stage.scrollTop = scrolling ? feed.top.current : 0
  }, [scrolling])
  function select(i: number) {
    if (view === 'featured') {
      const offset = (i - selection + total) % total
      if (offset) cue(offset === total - 1 || (offset !== 1 && i < selection) ? 'previous' : 'next')
      tuner.current?.(i)
    }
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
              arcade: 'FT Arcade',
            }[view] ?? '') + ' — ') + 'Finn Tang'
    const change = () => {
      const dest = route()
      if (scrolling) feed.top.current = document.getElementById('stage')!.scrollTop
      if (dest === 'studio' && view !== 'project') feed.top.current = 0
      if (dest.startsWith('project/') && view !== 'project') setReturn(view)
      if (
        (dest === 'about' || dest === 'contact' || dest === 'work') &&
        (view === 'studio' || view === 'featured')
      )
        setBack(view)
      if (dest === 'featured' && project) setSelection(projects.indexOf(project))
      setLightbox(null)
      setPath(dest)
      cue(dest === 'studio' ? 'back' : 'route')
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
  }, [path, view, returnTo, back, lightbox, scrolling])
  return (
    <div className={'app mode-' + view}>
      <Header view={view} />
      <main id="stage" className={scrolling ? 'scroll-stage' : ''} tabIndex={-1}>
        <div className="studio-stage" hidden={!room}>
          {room && <Studio view={view} selection={selection} select={select} tuner={tuner} />}
          {view === 'featured' && <Showcase selection={selection} select={select} />}
          {view === 'arcade' && <Game />}
          <Utilities home={view === 'studio'} />
        </div>
        {scrolling && <Archive state={feed} back="studio" embedded />}
        {view === 'work' && <Archive state={archive} back={back} />}
        {view === 'project' && project && (
          <CaseStudy
            key={project.id}
            p={project}
            back={returnTo}
            state={returnTo === 'studio' ? feed : archive}
            lightbox={lightbox}
            show={setLightbox}
          />
        )}
        {view === 'about' && <Profile back={back} />}
        {view === 'contact' && <Contact back={back} />}
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
