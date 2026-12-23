import { ArrowUpRight } from 'lucide-react'
import './phones.css'

const screens = [
  ['today', 'Today', 'Morning in Providence, evening in Ningbo and notes about making dumplings.'],
  ['photos', 'Photos', 'A shared album of meals, landscapes and ordinary moments.'],
  ['books', 'Reading', 'Two bookmarks on the same reading shelf.'],
]

function StatusBar() {
  return (
    <svg className="device-status" viewBox="0 0 393 46" aria-hidden="true">
      <text
        x="77"
        y="31"
        fontSize="16"
        fill="currentColor"
        textAnchor="middle"
        fontFamily="Arial"
        fontWeight="700"
      >
        10:20
      </text>
      <rect x="144" y="8" width="105" height="31" rx="16" />
      <circle cx="232" cy="23" r="5.8" fill="#11141b" />
      <circle cx="233" cy="22" r="2" fill="#323549" />
      <path d="M276 30v-4h3v4zm5 0v-7h3v7zm5 0V20h3v10zm5 0V17h3v13z" />
      <path d="M299 21q9-8 18 0l-2 2q-7-6-14 0zm3.5 3.5q5.5-5 11 0l-2 2q-3.5-3-7 0zm3.5 3.5q2-2 4 0l-2 2z" />
      <rect x="322" y="18" width="22" height="12" rx="3" stroke="currentColor" fill="none" />
      <rect x="324" y="20" width="18" height="8" rx="1" />
      <path d="M346 22h1v4h-1z" />
    </svg>
  )
}

export function FamilyPhones() {
  return (
    <section className="pocket" aria-label="FamilyBoard on mobile">
      <div className="phones">
        {screens.map(([page, label, description]) => (
          <a
            href={'familyboard/index.html#' + page}
            key={page}
            aria-label={'Try FamilyBoard — ' + label}
            target="_blank"
            rel="noreferrer"
          >
            <div className="device">
              <div>
                <StatusBar />
                <img
                  src={'work/familyboard/phone-' + page + '.webp'}
                  width="393"
                  height="816"
                  loading="lazy"
                  alt={description}
                />
                <div className="device-home" />
              </div>
            </div>
            <span>
              {label} <ArrowUpRight size={16} />
            </span>
          </a>
        ))}
      </div>
    </section>
  )
}
