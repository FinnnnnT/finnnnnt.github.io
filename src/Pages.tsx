import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileDown,
  LayoutGrid,
  List,
  Mail,
  Maximize2,
  Pause,
  Play,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { projects, type Project } from './projects'
import { media, personal } from './media'
import { captions } from './captions'
import './pages.css'

export const number = (n: number) => String(n).padStart(2, '0')
const clips = ['liftwell', 'zhulong', 'tidebound', 'realityeater', 'monolith', 'shmupformer']
const types = ['All', 'Games', 'Interactive', 'Objects', 'Art']
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export function Film({ p, play }: { p: Project; play: boolean }) {
  const clip = clips.includes(p.id)
  const src = clip ? 'loops/' + p.id + '.webp' : media[p.id].cover
  return (
    <div className="film" aria-hidden="true">
      <img src={src} alt="" loading="lazy" />
      {play && clip && (
        <video key={p.id} autoPlay muted loop playsInline poster={src} src={'loops/' + p.id + '.mp4'} />
      )}
    </div>
  )
}

export function usePopState() {
  const [filter, setFilter] = useState(types[0]),
    [query, setQuery] = useState(''),
    [list, setList] = useState(false)
  const top = useRef(0)
  const results = projects.filter(
    (p) =>
      (filter === 'All' || p.type === filter) &&
      [p.title, p.category, p.type, p.role, p.year, ...p.tools]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  return { filter, setFilter, query, setQuery, list, setList, top, results }
}
type State = ReturnType<typeof usePopState>
function Close({ back }: { back: string }) {
  return (
    <a className="circle" aria-label="Close" href={'#' + back}>
      <X />
    </a>
  )
}
export function Archive({ state: s, back }: { state: State; back: string }) {
  const container = useRef<HTMLElement>(null),
    search = useRef<HTMLInputElement>(null)
  const [hover, setHover] = useState('')
  useLayoutEffect(() => {
    container.current!.scrollTop = s.top.current
  }, [])
  useEffect(() => {
    const find = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== search.current) {
        e.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('keydown', find)
    return () => window.removeEventListener('keydown', find)
  }, [])
  function reset() {
    container.current!.scrollTop = 0
    s.top.current = 0
  }
  return (
    <section
      className="sheet archive"
      ref={container}
      onScroll={(e) => (s.top.current = e.currentTarget.scrollTop)}
    >
      <div className="page-wrap">
        <div className="page-heading">
          <h1>
            All projects<sup>{number(s.results.length)}</sup>
          </h1>
          <Close back={back} />
        </div>
        <div className="controls">
          <div className="filters">
            {types.map((t) => (
              <button
                key={t}
                aria-pressed={t === s.filter}
                onClick={() => {
                  s.setFilter(t)
                  reset()
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <label className="search">
            <Search size={16} />
            <input
              aria-label="Search projects"
              ref={search}
              value={s.query}
              placeholder="Search projects"
              onChange={(e) => {
                s.setQuery(e.target.value)
                reset()
              }}
            />
            {s.query ? (
              <button
                aria-label="Clear search"
                onClick={() => {
                  s.setQuery('')
                  reset()
                }}
              >
                <X size={16} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </label>
          <div className="views">
            {[LayoutGrid, List].map((Icon, i) => (
              <button
                key={i}
                aria-label={i ? 'List view' : 'Grid view'}
                aria-pressed={s.list === !!i}
                onClick={() => {
                  s.setList(!!i)
                  reset()
                }}
              >
                <Icon size={19} />
              </button>
            ))}
          </div>
        </div>
        <div className={s.list ? 'items list' : 'items grid'}>
          {s.results.map((p) => {
            const n = projects.indexOf(p)
            return (
              <a
                href={'#project/' + p.id}
                key={p.id}
                onPointerEnter={() => setHover(p.id)}
                onPointerLeave={() => setHover('')}
                onFocus={() => setHover(p.id)}
                onBlur={() => setHover('')}
              >
                <span className="order mono">{number(n + 1)}</span>
                <Film p={p} play={hover === p.id && !reduce()} />
                <h2>{p.title}</h2>
                <span className="category mono">{p.category}</span>
                <span className="year mono">{p.year}</span>
                <ArrowUpRight className="forward" size={22} />
              </a>
            )
          })}
        </div>
        {!s.results.length && (
          <div className="empty">
            No projects match this search.
            <button
              className="button"
              onClick={() => {
                s.setFilter('All')
                s.setQuery('')
                reset()
              }}
            >
              Reset filters
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
function Viewer({ p, index, show }: { p: Project; index: number; show: (n: number | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [zoom, setZoom] = useState(false)
  const gallery = media[p.id].gallery
  function step(d: number) {
    setZoom(false)
    show((index + d + gallery.length) % gallery.length)
  }
  const start = useRef(0)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className="viewer"
      ref={ref}
      aria-label={p.title + ' images'}
      onCancel={(e) => {
        e.preventDefault()
        show(null)
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1)
        if (e.key === 'ArrowLeft') step(-1)
        if (e.key === 'Escape') {
          e.stopPropagation()
          e.preventDefault()
          show(null)
        }
      }}
    >
      <div className="viewer-top">
        <strong>{p.title}</strong>
        <div className="mono">
          {number(index + 1)} / {number(gallery.length)}
        </div>
        <button
          className="circle"
          onClick={() => setZoom(!zoom)}
          aria-label={zoom ? 'Zoom out' : 'Zoom in'}
        >
          {zoom ? <ZoomOut /> : <ZoomIn />}
        </button>
        <button className="circle" onClick={() => show(null)} aria-label="Close image">
          <X />
        </button>
      </div>
      <div
        key={index}
        className={'large' + (zoom ? ' zoom' : '')}
        onTouchStart={(e) => (start.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const d = e.changedTouches[0].clientX - start.current
          if (!zoom && Math.abs(d) > 65) step(d > 0 ? -1 : 1)
        }}
      >
        <img onClick={() => setZoom(!zoom)} src={gallery[index]} alt={captions[p.id][index]} />
      </div>
      <div className="viewer-nav">
        <button className="circle" onClick={() => step(-1)} aria-label="Previous image">
          <ChevronLeft />
        </button>
        <span>{captions[p.id][index]}</span>
        <button className="circle" onClick={() => step(1)} aria-label="Next image">
          <ChevronRight />
        </button>
      </div>
    </dialog>
  )
}
export function CaseStudy({
  p,
  back,
  state,
  lightbox,
  show,
}: {
  p: Project
  back: string
  state: State
  lightbox: number | null
  show: (i: number | null) => void
}) {
  const [play, setPlay] = useState(!reduce())
  const collection = back === 'work' && state.results.includes(p) ? state.results : projects
  const here = collection.indexOf(p)
  const next = collection[(here + 1) % collection.length],
    prev = collection[(here - 1 + collection.length) % collection.length]
  const gallery = media[p.id].gallery
  const detailLink = (project: Project) => '#project/' + project.id
  return (
    <article className="sheet case">
      <div className="page-wrap">
        <div className="case-tools">
          <a href={'#' + back} className="textlink mono">
            <ArrowLeft size={17} />
            {back === 'featured'
              ? 'Showcase'
              : back === 'arcade'
                ? 'Arcade'
                : back === 'about'
                  ? 'About'
                  : 'All projects'}
          </a>
          {collection.length > 1 && (
            <>
              <a href={detailLink(prev)} className="circle" aria-label="Previous project">
                <ChevronLeft />
              </a>
              <span className="mono">
                {number(here + 1)} / {number(collection.length)}
              </span>
              <a href={detailLink(next)} className="circle" aria-label="Next project">
                <ChevronRight />
              </a>
            </>
          )}
        </div>
        <div className="case-intro">
          <div className="brief">
            <div className="overline mono">
              {p.year} &nbsp; / &nbsp; {p.category}
            </div>
            <h1>{p.title}</h1>
            <p>{p.intro}</p>
            <dl>
              <dt className="mono">Role</dt>
              <dd>{p.role}</dd>
              <dt className="mono">Tools</dt>
              <dd>{p.tools.join(' · ')}</dd>
            </dl>
            <div className="links">
              {p.links.map((l) => (
                <a className="button" key={l.href} href={l.href} target="_blank" rel="noreferrer">
                  {l.label} <ArrowUpRight size={17} />
                </a>
              ))}
            </div>
          </div>
          <div className="case-cover">
            <Film p={p} play={play} />
            {clips.includes(p.id) && (
              <button
                className="circle"
                aria-label={play ? 'Pause preview' : 'Play preview'}
                onClick={() => setPlay(!play)}
              >
                {play ? <Pause /> : <Play />}
              </button>
            )}
          </div>
        </div>
        <div className="process">
          {p.sections.map((s, i) => (
            <section key={s.heading}>
              <span className="mono">{number(i + 1)} /</span>
              <h2>{s.heading}</h2>
              <p>{s.body}</p>
            </section>
          ))}
        </div>
        <div className="gallery-heading">
          <h2>Project gallery</h2>
          <span className="mono">{number(gallery.length)} images</span>
        </div>
        <div className="gallery">
          {gallery.map((src, i) => (
            <button key={src} onClick={() => show(i)} aria-label={'Enlarge image ' + (i + 1)}>
              <img src={src} alt={captions[p.id][i]} loading="lazy" />
              <Maximize2 size={17} />
            </button>
          ))}
        </div>
        {collection.length > 1 && (
          <a className="next" href={detailLink(next)}>
            <span className="mono">Next project</span>
            <strong>{next.title}</strong>
            <ArrowRight />
          </a>
        )}
      </div>
      {lightbox !== null && <Viewer p={p} index={lightbox} show={show} />}
    </article>
  )
}
const email = 'tangzining3@gmail.com'
const social = [
  ['LinkedIn', 'https://www.linkedin.com/in/zining-tang'],
  ['Instagram', 'https://www.instagram.com/finntang_works/'],
  ['itch.io', 'https://finntang2004.itch.io/'],
  ['Résumé', 'resume.pdf'],
]
export function Contact({ back }: { back: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      location.href = 'mailto:' + email
    }
  }
  return (
    <section className="overlay contact">
      <div className="contact-inner">
        <div className="page-heading">
          <span className="overline mono">Contact / Finn Tang</span>
          <Close back={back} />
        </div>
        <h1>
          Get in touch<span>.</span>
        </h1>
        <div className="address">
          <a href={'mailto:' + email}>{email}</a>
          <button className="circle" onClick={copy} aria-label={copied ? 'Copied' : 'Copy email'}>
            {copied ? <Check /> : <Copy />}
          </button>
          {copied && <small role="status">Copied</small>}
        </div>
        <div className="social">
          {social.map(([label, href]) => (
            <a key={href} href={href} target="_blank" rel="noreferrer">
              {label}
              <ArrowUpRight size={18} />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
export function Profile({ back }: { back: string }) {
  const images = [
    ['Finn Tang', personal.portrait],
    ['Climbing', personal.climbing],
    ['Boxing', personal.boxing],
  ]
  const [pic, setPic] = useState(0)
  return (
    <section className="sheet profile">
      <div className="page-wrap">
        <div className="page-heading">
          <span className="overline mono">About / Designer profile</span>
          <Close back={back} />
        </div>
        <div className="bio">
          <div className="photo">
            <img key={pic} src={images[pic][1]} alt={images[pic][0]} />
            <div className="photo-nav mono">
              <button aria-label="Previous photograph" onClick={() => setPic((pic + 2) % 3)}>
                <ArrowLeft />
              </button>
              <span>
                {number(pic + 1)} / {images[pic][0]}
              </span>
              <button aria-label="Next photograph" onClick={() => setPic((pic + 1) % 3)}>
                <ArrowRight />
              </button>
            </div>
          </div>
          <div className="bio-copy">
            <h1>Hi, I’m Finn.</h1>
            <p className="lead">
              I design games and objects. Sometimes the controller is a camera. Sometimes it’s a table
              full of people.
            </p>
            <p>
              I’m Zining “Finn” Tang, an industrial design student at Rhode Island School of Design. My
              work moves between Unreal Engine, the woodshop, and the playtest table.
            </p>
            <p>
              In <a href="#project/realityeater">REALITYEATER</a>, you feed a digital pet by holding
              things up to your webcam. In <a href="#project/tidebound">Tide Bound</a>, you negotiate the
              future of a coastline with your friends. I like finding the smallest action that makes a
              world feel real.
            </p>
            <p>
              Away from the desk, I climb, box, and draw manga. I’m drawn to the strange machinery in{' '}
              <i>Dorohedoro</i> and the uncomfortable choices in <i>Detroit: Become Human</i>.
            </p>
            <div className="links">
              <a className="button" href="resume.pdf" target="_blank" rel="noreferrer">
                Résumé <FileDown size={16} />
              </a>
              <a className="button" href="#contact">
                Contact <Mail size={16} />
              </a>
            </div>
            <a
              className="textlink mono"
              href="https://finntang2004.itch.io/midnight-deck"
              rel="noreferrer"
              target="_blank"
            >
              Midnight Deck &nbsp; / &nbsp; Playdate <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
