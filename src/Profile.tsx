import { useRef, useState, type KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, FileDown, Mail, X } from 'lucide-react'
import { personal } from './media'
import './profile.css'

const photos = [
  { label: 'Finn Tang', src: personal.portrait, alt: 'Finn in round glasses by a waterfall' },
  { label: 'Climbing', src: personal.climbing, alt: 'Climbing an indoor wall with multicolored holds' },
  { label: 'Boxing', src: personal.boxing, alt: 'Black-and-white photograph of boxing practice' },
]

const favorites = [
  {
    label: 'Games',
    picks: [
      [
        'Hollow Knight: Silksong',
        'about/silksong.webp',
        'The rhythm of moving through a place that feels alive.',
      ],
      [
        'Detroit: Become Human',
        'about/detroit.webp',
        'Small decisions that change who gets to tell the story.',
      ],
    ],
  },
  {
    label: 'Films',
    picks: [
      ['The Substance', 'about/substance.webp', 'How far someone will go to live in a different body.'],
      [
        'The Best Offer',
        'about/best-offer.webp',
        'The pleasure of trying to spot a forgery, then doubting everything.',
      ],
    ],
  },
  {
    label: 'Manga',
    picks: [
      [
        'Claymore',
        'about/claymore.webp',
        'Cold steel and the thin line between a hunter and a monster.',
      ],
      [
        'Dorohedoro',
        'about/dorohedoro.webp',
        'The way magic looks at home in an industrial back alley.',
      ],
    ],
  },
  {
    label: 'Sports',
    picks: [
      [
        'Climbing',
        personal.climbing,
        'Reading a route from the ground, then figuring it out again on the wall.',
      ],
      ['Boxing', personal.boxing, 'How a fraction of a second changes the distance between two people.'],
    ],
  },
]

function Portrait() {
  const [frame, setFrame] = useState(0)
  const photo = photos[frame]
  return (
    <figure className="finn-portrait" aria-label="Personal photographs">
      <div className="finn-photo">
        <img key={photo.src} src={photo.src} alt={photo.alt} />
      </div>
      <figcaption>
        <span className="mono" aria-live="polite" aria-atomic="true">
          <b>0{frame + 1}</b> / 03 &nbsp; {photo.label}
        </span>
        <button
          aria-label="Previous photograph"
          onClick={() => setFrame((frame + photos.length - 1) % photos.length)}
        >
          <ArrowLeft size={20} />
        </button>
        <button aria-label="Next photograph" onClick={() => setFrame((frame + 1) % photos.length)}>
          <ArrowRight size={20} />
        </button>
      </figcaption>
    </figure>
  )
}

function Favorites() {
  const [index, setIndex] = useState(0)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  function changeTab(e: KeyboardEvent<HTMLButtonElement>) {
    const count = favorites.length
    const next = (
      {
        ArrowRight: (index + 1) % count,
        ArrowLeft: (index + count - 1) % count,
        Home: 0,
        End: count - 1,
      } as Record<string, number>
    )[e.key]
    if (next === undefined) return
    e.preventDefault()
    setIndex(next)
    buttons.current[next]?.focus()
  }
  return (
    <section className="finn-favorites" aria-labelledby="favorites-heading">
      <div className="finn-tabs">
        <h2 id="favorites-heading">
          My favorites<span>.</span>
        </h2>
        <div role="tablist" aria-label="Favorite things">
          {favorites.map(({ label }, i) => (
            <button
              key={label}
              ref={(el) => {
                buttons.current[i] = el
              }}
              type="button"
              role="tab"
              id={'favorite-tab-' + i}
              aria-controls={'favorite-panel-' + i}
              aria-selected={index === i}
              tabIndex={index === i ? 0 : -1}
              onKeyDown={changeTab}
              onClick={() => setIndex(i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {favorites.map(({ label, picks }, i) => (
        <div
          role="tabpanel"
          key={label}
          id={'favorite-panel-' + i}
          aria-labelledby={'favorite-tab-' + i}
          hidden={i !== index}
          tabIndex={0}
        >
          {picks.map(([title, src, note], idx) => (
            <figure key={title}>
              <div className="finn-slide">
                <img src={src} alt="" loading="lazy" />
                <span className="mono" aria-hidden="true">
                  {String.fromCharCode(65 + i)} 0{idx + 1}
                </span>
              </div>
              <figcaption>
                <h3>{title}</h3>
                <p>{note}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      ))}
    </section>
  )
}

export function Profile({ back }: { back: string }) {
  return (
    <section className="overlay finn-profile" aria-labelledby="profile-heading">
      <div className="finn-inner">
        <div className="page-heading">
          <span className="overline mono">About / Zining Tang</span>
          <a className="circle" href={'#' + back} aria-label="Close">
            <X />
          </a>
        </div>
        <div className="finn-intro">
          <h1 id="profile-heading">
            Hi, I’m Finn<span>.</span>
          </h1>
          <Portrait />
          <div className="finn-summary">
            <p>
              I’m a game designer and technical artist. At Duke, I’m the creative director and art lead
              for <a href="#project/pleaseactnormal">Please Act Normal</a>, our 18-month capstone. My
              team of nine is building a first-person narrative horror game for Steam.
            </p>
            <dl>
              <div>
                <dt className="mono">Now</dt>
                <dd>
                  <strong>Duke University</strong>
                  MEng student in Game Design, Development &amp; Innovation (GDDI)
                </dd>
              </div>
              <div>
                <dt className="mono">Summer 2026</dt>
                <dd>
                  <strong>NetEase Games</strong>Technical Artist Intern, Tianxia Division
                </dd>
              </div>
              <div>
                <dt className="mono">2022 – 2026</dt>
                <dd>
                  <strong>Rhode Island School of Design</strong>BFA in Industrial Design
                </dd>
              </div>
            </dl>
            <div className="links">
              <a className="button" href="resume.pdf" target="_blank" rel="noreferrer">
                Résumé <FileDown size={17} />
              </a>
              <a className="button" href="#contact">
                Get in touch <Mail size={17} />
              </a>
            </div>
          </div>
        </div>
        <div className="finn-projects">
          <span className="mono">More games</span>
          <a href="#project/tinyescape">
            Tiny Escape <ArrowUpRight size={17} />
          </a>
          <a href="#project/liftwell">
            Liftwell <ArrowUpRight size={17} />
          </a>
          <a href="https://finntang2004.itch.io/midnight-deck" target="_blank" rel="noreferrer">
            Midnight Deck <ArrowUpRight size={17} />
          </a>
        </div>
        <Favorites />
      </div>
    </section>
  )
}
