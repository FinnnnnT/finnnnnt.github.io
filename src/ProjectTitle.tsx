import { Fragment, type CSSProperties } from 'react'
import type { Project } from './projects'
import './titles.css'

// Keep words together and reserve the final line breaks throughout the entrance.
// A single accessible name prevents the live region from reading individual glyphs.
export function ProjectTitle({ project, showcase = false }: { project: Project; showcase?: boolean }) {
  const { title, id } = project
  const words = title.split(' ')
  const length = Array.from(words.join('')).length
  let index = 0
  return (
    <h1
      className={'project-mark' + (title.length > 8 ? ' long' : '')}
      aria-label={title}
      data-name={showcase ? id : undefined}
      data-project={showcase ? undefined : id}
      data-motion={id}
      style={{ '--length': length } as CSSProperties}
    >
      {words.map((word, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="title-word" aria-hidden="true">
            {Array.from(word, (letter, j) => (
              <span className="glyph" key={j} style={{ '--i': index++ } as CSSProperties}>
                {letter}
              </span>
            ))}
            {!showcase && i === words.length - 1 && <span className="title-stop">.</span>}
          </span>
        </Fragment>
      ))}
    </h1>
  )
}
