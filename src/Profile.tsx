import { useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, FileDown, Mail, X } from 'lucide-react'
import { personal } from './media'
import { Shelf } from './Shelf'
import './profile.css'

const photos = [
  { src: personal.portrait, alt: 'Studio portrait of Finn Tang in a black jacket' },
  { src: personal.waterfall, alt: 'Finn in round glasses by a waterfall' },
]

function Portrait() {
  const [frame, setFrame] = useState(0)
  function flip() {
    setFrame((i) => 1 - i)
  }
  return (
    <figure className="finn-portrait" aria-label="Personal photographs">
      <button className="finn-photo" onClick={flip} aria-label="Switch photograph">
        {photos.map(({ src, alt }, i) => (
          <span key={src} className={frame === i ? 'print front' : 'print'} aria-hidden={frame !== i}>
            <img src={src} alt={alt} draggable={false} />
          </span>
        ))}
      </button>
      <figcaption>
        <span className="mono" aria-live="polite" aria-atomic="true">
          <b>0{frame + 1}</b> / 02
        </span>
        <button aria-label="Previous photograph" onClick={flip}>
          <ArrowLeft size={18} />
        </button>
        <button aria-label="Next photograph" onClick={flip}>
          <ArrowRight size={18} />
        </button>
      </figcaption>
    </figure>
  )
}

export function Profile({ back }: { back: string }) {
  return (
    <section className="overlay finn-profile" aria-labelledby="profile-heading">
      <div className="finn-inner">
        <div className="page-heading">
          <span className="overline mono">Zining Tang</span>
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
              Game designer and technical artist. Creative director and art lead on{' '}
              <a href="#project/pleaseactnormal">Please Act Normal</a>.
            </p>
            <dl>
              <div>
                <dt className="mono">Now</dt>
                <dd>
                  <strong>Duke University</strong>
                  MEng in Game Design, Development &amp; Innovation (GDDI)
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
                Contact <Mail size={17} />
              </a>
              <button
                className="jump-shelf"
                onClick={() => {
                  const shelf = document.getElementById('shelf')
                  shelf?.focus({ preventScroll: true })
                  shelf?.scrollIntoView({
                    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                      ? 'instant'
                      : 'smooth',
                    block: 'start',
                  })
                }}
              >
                Favorites <ArrowDown size={16} />
              </button>
            </div>
          </div>
        </div>
        <Shelf />
        <div className="finn-projects">
          <span className="mono">My games</span>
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
      </div>
    </section>
  )
}
