import { FamilyPhones } from './FamilyPhones'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Box,
  LayoutGrid,
  List,
  Maximize2,
  Pause,
  Play,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { ProjectTitle } from './ProjectTitle'
import { projects, type Project } from './projects'
import { media, models, clips, clipUrl, poster } from './media'
import { captions } from './captions'
import './pages.css'
import { proportions } from './ratios'

const ProductViewer = lazy(() => import('./ProductViewer'))
const edits: Record<string, [string, number[]]> = {
  liftwell: ['Inside the elevator', [1, 2, 1, 2]],
  zhulong: ['Anatomy of a boss', [2, 1, 2, 1]],
  tidebound: ['From coast to table', [1, 2, 1, 2, 2, 1, 3]],
  realityeater: ['Building a digital pet', [1, 2, 1, 2, 2, 2, 2]],
  tinyescape: ['After dark', [2]],
  nasa: ['From mold to wheel', [1, 2, 2, 1, 1, 2, 2, 1]],
  monolith: ['Constructing the ruins', [1, 2, 2, 1, 2, 1]],
  shmupformer: ['Prototypes and play', [1, 2, 3, 1, 2]],
  float: ['In the woodshop', [2, 1, 2]],
  birdhouse: ['Making the modules', [1, 2, 1, 2, 1]],
  fate: ['Characters and scenes', [1, 2, 1, 2, 1]],
  familyboard: ['Design & development', [1, 2, 1, 1, 2, 2, 2, 1, 1]],
  venom: ['Form and finish', [1, 2, 1, 3]],
  gate: ['Selected spreads', [2, 1, 2, 1]],
}

function Plates({ p, show }: { p: Project; show: (i: number) => void }) {
  const gallery = media[p.id].gallery
  const [heading, layout] = edits[p.id] ?? ['Project images', gallery.map(() => 1)]
  let start = 0
  return (
    <>
      <div className="gallery-heading">
        <h2>
          {heading}
          <span>.</span>
        </h2>
        <span className="mono">{number(gallery.length)} images</span>
      </div>
      <div className="gallery">
        {layout.map((size, row) => {
          const first = start
          start += size
          return (
            <div key={row} className={'spread spread-' + size}>
              {gallery.slice(first, start).map((src, k) => {
                const i = k + first,
                  ratio = proportions[p.id]?.[i] ?? 1.78
                return (
                  <figure key={src} style={{ flex: ratio }}>
                    <button onClick={() => show(i)} aria-label={'Enlarge image ' + (i + 1)}>
                      <img
                        style={{ aspectRatio: ratio }}
                        src={src}
                        alt={captions[p.id][i]}
                        loading="lazy"
                        decoding="async"
                      />
                      <Maximize2 size={17} />
                    </button>
                    <figcaption>
                      <span className="mono">Fig. {number(i + 1)}</span>
                      {captions[p.id][i]}
                    </figcaption>
                  </figure>
                )
              })}
            </div>
          )
        })}
      </div>
    </>
  )
}

export const number = (n: number) => String(n).padStart(2, '0')
const types = ['All', 'Games', 'Interactive', 'Objects', 'Art']
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export function Film({ p, play }: { p: Project; play: boolean }) {
  const clip = clips.includes(p.id)
  const src = poster(p.id)
  return (
    <div className="film" aria-hidden="true">
      <img src={src} alt="" loading="lazy" />
      {play && clip && (
        <video key={p.id} autoPlay muted loop playsInline poster={src} src={clipUrl(p.id)} />
      )}
    </div>
  )
}

export function usePopState() {
  const [filter, setFilter] = useState(types[0]),
    [query, setQuery] = useState(''),
    [list, setList] = useState(false),
    [pinned, setPinned] = useState('')
  const top = useRef(0)
  const results = projects.filter(
    (p) =>
      (filter === 'All' || p.type === filter) &&
      [p.title, p.category, p.type, p.role, p.year, ...p.tools]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  return { filter, setFilter, query, setQuery, list, setList, pinned, setPinned, top, results }
}
type State = ReturnType<typeof usePopState>
function Close({ back }: { back: string }) {
  return (
    <a className="circle" aria-label="Close" href={'#' + back}>
      <X />
    </a>
  )
}
const wideList = matchMedia('(min-width: 1000px) and (min-height: 540px) and (hover: hover)')

// Keep one image element across selections. Wait for the pointer to settle
// before starting a decoder so skimming the index doesn't start many videos.
function IndexPreview({ p, active }: { p: Project; active: boolean }) {
  const [playing, setPlaying] = useState('')
  useEffect(() => {
    setPlaying('')
    if (!active || reduce() || !clips.includes(p.id)) return
    const timer = window.setTimeout(() => setPlaying(p.id), 225)
    return () => window.clearTimeout(timer)
  }, [p.id, active])
  return (
    <a className="index-preview" href={'#project/' + p.id} tabIndex={-1} aria-label={'Open ' + p.title}>
      <Film p={p} play={playing === p.id} />
      <span className="mono">
        <b>{number(projects.indexOf(p) + 1)}</b>
        {p.title}
        <ArrowUpRight size={18} />
      </span>
    </a>
  )
}

export function Archive({
  state: s,
  back,
  embedded = false,
}: {
  state: State
  back: string
  embedded?: boolean
}) {
  const container = useRef<HTMLElement>(null),
    search = useRef<HTMLInputElement>(null)
  const [hover, setHover] = useState('')
  const [wide, setWide] = useState(wideList.matches)
  const preview =
    wide && s.list && !embedded ? (s.results.find((p) => p.id === s.pinned) ?? s.results[0]) : null
  function highlight(id: string) {
    setHover(id)
    if (preview) s.setPinned(id)
  }
  useEffect(() => {
    const resize = () => setWide(wideList.matches)
    wideList.addEventListener('change', resize)
    return () => wideList.removeEventListener('change', resize)
  }, [])
  useLayoutEffect(() => {
    if (!embedded) container.current!.scrollTop = s.top.current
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
    if (embedded) {
      container.current!.scrollIntoView()
      return
    }
    container.current!.scrollTop = 0
    s.top.current = 0
  }
  return (
    <section
      className={embedded ? 'archive stream' : 'sheet archive'}
      ref={container}
      onScroll={embedded ? undefined : (e) => (s.top.current = e.currentTarget.scrollTop)}
    >
      <div className="page-wrap">
        <div className="page-heading">
          <h1>
            All projects<sup>{number(s.results.length)}</sup>
          </h1>
          {!embedded && <Close back={back} />}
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
        <div className={preview ? 'archive-split' : undefined}>
          <div className={s.list ? 'items list' : 'items grid'}>
            {s.results.map((p) => {
              const n = projects.indexOf(p)
              return (
                <a
                  href={'#project/' + p.id}
                  key={p.id}
                  data-lit={preview?.id === p.id || undefined}
                  onPointerEnter={preview ? undefined : () => highlight(p.id)}
                  onPointerMove={
                    preview
                      ? () => {
                          if (hover !== p.id) highlight(p.id)
                        }
                      : undefined
                  }
                  onPointerLeave={(e) => {
                    if (document.activeElement !== e.currentTarget)
                      setHover((old) => (old === p.id ? '' : old))
                  }}
                  onFocus={(e) => {
                    highlight(p.id)
                    if (preview && e.currentTarget.matches(':focus-visible')) {
                      e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
                    }
                  }}
                  onBlur={() => setHover('')}
                >
                  <span className="order mono">{number(n + 1)}</span>
                  {!preview && (
                    <Film
                      p={p}
                      play={hover === p.id && !reduce() && matchMedia('(hover:hover)').matches}
                    />
                  )}
                  <h2>{p.title}</h2>
                  <span className="category mono">{p.category}</span>
                  <span className="year mono">{p.year === 'In production' ? 'In dev' : p.year}</span>
                  <ArrowUpRight className="forward" size={22} />
                </a>
              )
            })}
          </div>
          {preview && <IndexPreview p={preview} active={hover === preview.id} />}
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
  const [play, setPlay] = useState(false)
  const preview = useRef<HTMLVideoElement>(null)
  const [interactive, inspect] = useState(false)
  const [watch, showVideo] = useState(false)
  const family = p.id === 'familyboard'
  const model = models.includes(p.id),
    jam = p.id === 'tinyescape'
  const aspect = interactive ? 4 / 3 : clips.includes(p.id) || jam ? 16 / 9 : proportions[p.id].at(-1)
  const collection =
    (back === 'work' || back === 'studio') && state.results.includes(p) ? state.results : projects
  const here = collection.indexOf(p)
  const next = collection[(here + 1) % collection.length],
    prev = collection[(here - 1 + collection.length) % collection.length]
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
                  : back === 'studio'
                    ? 'Studio'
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
        <header className="case-title">
          <div className="overline mono">
            {p.year} &nbsp; / &nbsp; {p.category}
          </div>
          <ProjectTitle project={p} />
        </header>
        <div className="case-intro">
          <div className="brief">
            <p>{p.intro}</p>
            <dl>
              <dt className="mono">Role</dt>
              <dd>{p.role}</dd>
              {p.tools.length > 0 && (
                <>
                  <dt className="mono">Tools</dt>
                  <dd>{p.tools.join(' · ')}</dd>
                </>
              )}
              {jam && (
                <>
                  <dt className="mono">Jam</dt>
                  <dd>Duke GDDI · 5 days</dd>
                </>
              )}
              {p.id === 'pleaseactnormal' && (
                <>
                  <dt className="mono">Team</dt>
                  <dd>9 people · Duke GDDI</dd>
                  <dt className="mono">Timeline</dt>
                  <dd>18 months</dd>
                  <dt className="mono">Release</dt>
                  <dd>Planned for Steam</dd>
                </>
              )}
            </dl>
            <div className="links">
              {model && (
                <button
                  aria-pressed={interactive}
                  className="button"
                  onClick={() => inspect(!interactive)}
                >
                  {interactive ? 'Original image' : 'Rotate in 3D'} <Box size={18} />
                </button>
              )}
              {p.id === 'pleaseactnormal' && (
                <a className="button" href="#contact">
                  Contact Finn <ArrowUpRight size={17} />
                </a>
              )}
              {p.links.map((l) => (
                <a className="button" key={l.href} href={l.href} target="_blank" rel="noreferrer">
                  {l.label} <ArrowUpRight size={17} />
                </a>
              ))}
            </div>
          </div>
          <div className="case-cover" style={{ aspectRatio: aspect }}>
            {interactive ? (
              <Suspense fallback={<Film p={p} play={false} />}>
                <ProductViewer id={p.id} close={() => inspect(false)} />
              </Suspense>
            ) : family ? (
              <video
                className="family-film"
                controls
                playsInline
                preload="metadata"
                poster={poster(p.id)}
                aria-label="FamilyBoard — a film about staying close across time zones"
                src="work/familyboard/intro.mp4"
              >
                <track kind="captions" src="work/familyboard/en.vtt" srcLang="en" label="English" />
              </video>
            ) : watch ? (
              <iframe
                title="Tiny Escape gameplay"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                src="https://www.youtube-nocookie.com/embed/bOls1XBLLjY?autoplay=1&rel=0"
              />
            ) : clips.includes(p.id) ? (
              <div className="film">
                <video
                  ref={preview}
                  muted
                  playsInline
                  loop
                  autoPlay={!reduce()}
                  preload="metadata"
                  poster={poster(p.id)}
                  src={clipUrl(p.id)}
                  aria-label={p.title + ' preview'}
                  onPlaying={() => setPlay(true)}
                  onPause={() => setPlay(false)}
                  onError={() => setPlay(false)}
                />
              </div>
            ) : (
              <Film p={p} play={false} />
            )}
            {watch && (
              <button className="textlink return-clip mono" onClick={() => showVideo(false)}>
                Back to preview
              </button>
            )}
            {jam && !watch && (
              <button
                className="jam-play"
                onClick={() => showVideo(true)}
                aria-label="Play Tiny Escape gameplay"
              >
                <Play fill="currentColor" size={17} /> Full film
              </button>
            )}
            {clips.includes(p.id) && !family && !watch && (
              <button
                className="circle"
                aria-label={play ? 'Pause preview' : 'Play preview'}
                onClick={() => {
                  const v = preview.current!
                  if (!v.paused) return v.pause()
                  if (v.error) v.load()
                  void v.play().catch(() => setPlay(false))
                }}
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
        {family && <FamilyPhones />}
        {media[p.id].gallery.length > 0 && <Plates p={p} show={show} />}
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
