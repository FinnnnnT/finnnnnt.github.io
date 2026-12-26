import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import './shelf.css'
import { MangaBook } from './MangaBook'
import { cue } from './sound'

const collection = [
  {
    label: 'Games',
    format: 'handheld',
    picks: [
      ['Hollow Knight: Silksong', 'silksong'],
      ['Detroit: Become Human', 'detroit'],
    ],
  },
  {
    label: 'Films',
    format: 'strip',
    picks: [
      ['The Substance', 'substance'],
      ['The Best Offer', 'best-offer'],
    ],
  },
  {
    label: 'Manga',
    format: 'volume',
    picks: [
      ['Claymore', 'claymore'],
      ['Dorohedoro', 'dorohedoro'],
    ],
  },
  {
    label: 'Sports',
    format: 'ticket',
    picks: [
      ['Climbing', 'climbing'],
      ['Boxing', 'boxing'],
    ],
  },
] as const
const items = collection.flatMap(({ format, picks }, group) =>
  picks.map(([title, id]) => ({ group, format, title, id })),
)
const number = (value: number) => String(value + 1).padStart(2, '0')

function TicketArt({ climbing }: { climbing: boolean }) {
  return (
    <svg viewBox="0 0 180 120" fill="none" stroke="currentColor" strokeWidth="2.5">
      {climbing ? (
        <g>
          {Array.from({ length: 11 }, (_, i) => (
            <path
              key={i}
              d="M-16 119 36 51 54 68 101 9 192 129"
              transform={'translate(' + i * 2 + ' ' + i * 6 + ')'}
            />
          ))}
          <path d="M144 44V6M125 25H163M131 12L157 38M131 38L157 12" strokeWidth="4" />
        </g>
      ) : (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <path key={i} transform={'translate(0 ' + i * 12 + ')'} d="M6 43 91 7 174 43 91 78Z" />
          ))}
          <path d="M6 35V89M174 35V89M91 68V120M91 0V42" strokeWidth="7" />
          <path d="M6 80 91 114 174 80V89L91 124 6 89Z" fill="currentColor" />
        </g>
      )}
    </svg>
  )
}

// Keep the case stationary. Only the LCD changes when a physical key is pressed.
function Handheld({ index, change }: { index: number; change: (step: number) => void }) {
  return (
    <div
      className="artifact handheld"
      data-art={items[index].id}
      role="group"
      aria-label="FT Pocket game selector"
    >
      <span className="pocket-led" aria-hidden="true">
        Power
      </span>
      <button className="pocket-pad" aria-label="Previous game" onClick={() => change(-1)}>
        <span>
          <i />
        </span>
      </button>
      <button className="pocket-glass" aria-label="Next game cover" onClick={() => change(1)}>
        <span className="pocket-screen">
          {collection[0].picks.map(([, id]) => (
            <img
              key={id}
              src={'about/' + id + '.webp'}
              alt=""
              draggable={false}
              className={items[index].id === id ? 'lit' : ''}
            />
          ))}
        </span>
        <span className="pocket-badge" aria-hidden="true">
          <b>FT</b> Pocket
        </span>
      </button>
      <div className="pocket-keys">
        <button aria-label="Previous game with B" onClick={() => change(-1)}>
          B
        </button>
        <button aria-label="Next game" onClick={() => change(1)}>
          A
        </button>
      </div>
      <span className="pocket-speaker" />
    </div>
  )
}

function Collectible({ index }: { index: number }) {
  const { format, title, id } = items[index]
  const code = number(index)
  return (
    <span className={'artifact ' + format} data-art={id} aria-hidden="true">
      {format === 'ticket' ? (
        <>
          <span className="admit">
            <b>FT</b> ATHLETIC CLUB <i>№ {code}</i>
          </span>
          <strong>{title}</strong>
          <TicketArt climbing={id === 'climbing'} />
          <span className="stub">
            Admit one
            <i />
          </span>
        </>
      ) : (
        <>
          <img src={'about/' + id + '.webp'} draggable={false} alt="" />

          {format === 'strip' && (
            <>
              <span className="edge-code">FT &nbsp; K 500T &nbsp; ▶ &nbsp; {code} A</span>
              <i />
            </>
          )}
        </>
      )}
    </span>
  )
}

export function Shelf() {
  const [current, setCurrent] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const { group, title, id } = items[current]
  const selectGroup = (idx: number) => setCurrent(items.findIndex((item) => item.group === idx))
  const mangaStart = items.findIndex((item) => item.format === 'volume')
  const stepGame = (step: number) => {
    cue(step > 0 ? 'next' : 'previous')
    setCurrent((i) => (i + step + collection[0].picks.length) % collection[0].picks.length)
  }
  const advance = (offset: number) => setCurrent((i) => (i + offset + items.length) % items.length)
  function key(e: KeyboardEvent<HTMLElement>) {
    const withinTabs = tabs.current.includes(e.target as HTMLButtonElement)
    const index = withinTabs ? group : current
    const count = withinTabs ? collection.length : items.length
    const destination = (
      {
        ArrowRight: (index + 1) % count,
        ArrowLeft: (index + count - 1) % count,
        End: count - 1,
        Home: 0,
      } as Record<string, number>
    )[e.key]
    if (destination === undefined) return
    e.preventDefault()
    if (withinTabs) {
      selectGroup(destination)
      tabs.current[destination]?.focus()
    } else setCurrent(destination)
  }
  return (
    <section id="shelf" tabIndex={-1} aria-labelledby="favorites-heading" onKeyDown={key}>
      <div className="shelf-head">
        <h2 id="favorites-heading">
          Favorites<span>.</span>
        </h2>
        <div
          role="tablist"
          aria-label="Favorite things"
          style={{ '--selected': group } as CSSProperties}
        >
          {collection.map(({ label }, i) => (
            <button
              key={label}
              ref={(el) => {
                tabs.current[i] = el
              }}
              role="tab"
              id={'shelf-tab-' + i}
              aria-controls="shelf-view"
              aria-selected={group === i}
              tabIndex={group === i ? 0 : -1}
              onClick={() => selectGroup(i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div role="tabpanel" id="shelf-view" aria-labelledby={'shelf-tab-' + group}>
        <div
          className="showpiece"
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse' || e.buttons || group === 2) return
            const area = e.currentTarget.getBoundingClientRect()
            const x = (e.clientX - area.left) / area.width - 0.5
            const y = (e.clientY - area.top) / area.height - 0.5
            e.currentTarget.style.setProperty('--tilt', `rotateX(${-y * 6}deg) rotateY(${x * 8}deg)`)
          }}
          onPointerLeave={(e) => e.currentTarget.style.removeProperty('--tilt')}
          onPointerDownCapture={() => {
            swiped.current = false
          }}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            pointer.current = { x: e.clientX, y: e.clientY }
            const target = (e.target as Element).closest('button') ?? e.currentTarget
            target.setPointerCapture(e.pointerId)
          }}
          onPointerCancel={() => {
            pointer.current = null
          }}
          onPointerUp={(e) => {
            const pos = pointer.current
            if (!pos || !e.isPrimary) return
            pointer.current = null
            const delta = e.clientX - pos.x
            if (Math.abs(delta) > 36 && Math.abs(delta) > Math.abs(e.clientY - pos.y)) {
              swiped.current = true
              advance(delta < 0 ? 1 : -1)
            }
          }}
          onClickCapture={(e) => {
            if (swiped.current && e.detail !== 0) e.stopPropagation()
          }}
        >
          {group === 0 ? (
            <Handheld index={current} change={stepGame} />
          ) : items[current].format === 'volume' ? (
            <MangaBook
              page={current - mangaStart}
              change={(page) => setCurrent(mangaStart + page)}
              picks={collection[group].picks}
            />
          ) : (
            <button
              className="inspect"
              aria-label={'Next favorite, currently ' + title}
              onClick={() => advance(1)}
            >
              <Collectible index={current} key={id} />
            </button>
          )}
        </div>
        <div className="shelf-info">
          <div className="shelf-caption" aria-live="polite" aria-atomic="true">
            <h3 key={id}>{title}</h3>
          </div>
          <div className="shelf-dial mono">
            <button className="circle" aria-label="Previous favorite" onClick={() => advance(-1)}>
              <ArrowLeft size={18} />
            </button>
            <span>
              <b>{number(current)}</b> / {number(items.length - 1)}
            </span>
            <button className="circle" aria-label="Next favorite" onClick={() => advance(1)}>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
