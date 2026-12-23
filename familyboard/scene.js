// Two waterfronts drawn on the same horizon.
export function landscape(id, night) {
  const west = id === 'finn'
  const [sky, glow, haze, far, mid, near, water, lit, accent] = night
    ? ['#182e53', '#577d91', '#7898a2', '#3f627d', '#223f60', '#122c4c', '#264869', '#fad997', '#112845']
    : ['#fae2bb', '#fdecc9', '#f9cf96', '#df9c6b', '#af5943', '#733f36', '#dca474', '#fbe6a8', '#36574e']
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const trees = repeat(
    18,
    (i) =>
      `<ellipse cx="${235 + i * 19}" cy="${128 - 4 * Math.sin(i)}" rx="${6 + (i % 5)}" ry="${6 + (i % 4) * 3}" fill="${i % 3 ? accent : near}"/>`,
  )
  const blocks = repeat(15, (i) => {
    const h = 14 + ((i * 29) % (west ? 30 : 47))
    return `<path d="M${239 + i * 23} 130 v-${h}h${19 + (i % 5)}v${h}" fill="${i % 3 ? far : haze}"/>`
  })
  const tower = (
    x,
    y,
    w,
    cols,
  ) => `<g transform="translate(${x} ${y})"><path d="M0 0h${w}v${134 - y}H0" fill="${mid}"/><path d="M${w * 0.69} 0h${w * 0.31}v${134 - y}h-${w * 0.31}" fill="${near}" opacity=".5"/>
 ${repeat(Math.floor((127 - y) / 8), (j) => repeat(cols, (k) => `<path fill="${lit}" opacity="${(j * 5 + 3 * k) % 7 < 3 ? 0.8 : 0.14}" d="M${3 + (k * (w - 3)) / cols} ${j * 8 + 4}h3v4h-3z"/>`))}</g>`
  const ri = `${tower(278, 98, 44, 5)}${tower(460, 61, 32, 4)}${tower(497, 88, 40, 5)}
 <g fill="${mid}"><path d="M405 58v-8h6v-8h5V30h2V18h2v12h2v12h5v8h6v8"/><path d="M402 62v-6h34v6M397 76V62h44v14"/></g>
 ${tower(402, 60, 34, 5)}${tower(397, 77, 44, 6)}
 <path fill="${near}" d="M329 136V93h55v43zM334 92q3-17 18-17v-4h2v-9h1v9h2v4q15 1 18 17zM315 116h85v18h-85z"/>
 <path fill="${lit}" d="M329 96h51v3h-51zM333 101h3v16h-3zM342 101h3v16h-3zM351 101h3v16h-3zM360 101h3v16h-3zM369 101h3v16h-3z"/>`
  const cn = `${tower(265, 93, 26, 3)}${tower(294, 74, 26, 3)}${tower(324, 63, 31, 4)}${tower(356, 94, 51, 6)}${tower(508, 63, 45, 5)}
 <path fill="${mid}" d="M323 65l31-19v19zm184 0 42-23v23z"/>
 <g transform="translate(449 16)" fill="${near}"><path d="M-2 35 0 2 2 35"/>
 ${repeat(6, (i) => `<g transform="translate(0 ${i * 15 + 21}) scale(${0.52 + i * 0.1})"><path d="M-22 0Q-3-4 0-13Q5-3 22 0Q32 2 37-4L33 3L22 7H-22L-32 3L-37-4Q-30 2-22 0M-18 5h36v26h-36z"/><path fill="${lit}" d="M-18 8h36v2h-36zM-14 12h4v6h-4zM-2 12h4v6h-4zM10 12h4v6h-4z"/></g>`)}
 </g>`
  return `<svg viewBox="0 0 560 170" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
 <defs>
 <linearGradient id="sky${id}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".8" stop-color="${glow}"/></linearGradient>
 <linearGradient id="veil${id}" x2="1" y2="0"><stop offset=".15" stop-color="${sky}"/><stop offset=".6" stop-color="${sky}" stop-opacity="0"/></linearGradient>
 </defs>
 <path fill="url(#sky${id})" d="M0 0h560v170H0z"/>
 ${
   night
     ? repeat(
         34,
         (i) =>
           `<circle cx="${148 + ((i * 83) % 403)}" cy="${6 + ((i * 37) % 71)}" r="${i % 3 ? 0.8 : 1.5}" fill="#fffce5" opacity=".72"/>`,
       ) + `<path d="M386 17a18 18 0 1 0 16 26 18 18 0 0 1-16-26" fill="#fff6ce"/>`
     : `<circle cx="${west ? 302 : 381}" cy="53" r="30" fill="#fff5ce"/><path fill="#fff6d8" opacity=".67" d="M221 67q4-7 30-8t31 2h59q12 0 17 6zM399 29q12-8 24-4 29-19 42 2 32-3 38 2z"/>
 <path stroke="${near}" fill="none" stroke-width="1.5" d="M335 31q6-1 8 4 4-6 9-6M362 41q3-1 6 3 2-4 6-4M307 22q4-1 6 3 3-4 7-4"/>`
 }
 <path d="M107 129Q160 108 207 117T311 87Q330 73 359 92T462 89Q494 69 521 74L560 46V145H107" fill="${haze}"/>
 ${blocks}${west ? ri : cn}${trees}
 <path d="M0 133h560v37H0z" fill="${water}"/>
 ${repeat(37, (i) => `<rect x="${193 + ((i * 107) % 353)}" y="${137 + ((i * 17) % 32)}" width="${(i % 4) * 6 + 7}" height="1.5" rx=".7" fill="${i % 3 ? lit : near}" opacity="${i % 3 ? 0.57 : 0.34}"/>`)}
 <path d="M178 130h382v9q-39-2-53 14h-7q-18-19-72-13-38 0-55 13h-7q-9-11-48-13-49-4-70 8z" fill="${near}"/>
 <path d="M0 0h560v170H0z" fill="url(#veil${id})"/></svg>`
}
