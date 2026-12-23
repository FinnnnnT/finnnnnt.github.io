// Paths are relative to the site root so this also works on GitHub project pages.
function project(slug: string, count: number) {
  const dir = `work/${slug}`
  return {
    cover: `${dir}/cover.webp`,
    gallery: Array.from({ length: count }, (_, i) => `${dir}/${String(i + 1).padStart(2, '0')}.webp`),
  }
}

export const media: Record<string, { cover: string; gallery: string[] }> = {
  pleaseactnormal: { cover: 'work/pleaseactnormal/title.svg', gallery: [] },
  tinyescape: project('tinyescape', 2),
  liftwell: project('liftwell', 6),
  zhulong: project('zhulong', 6),
  tidebound: project('tidebound', 12),
  realityeater: project('realityeater', 12),
  nasa: project('nasa', 12),
  monolith: project('monolith', 9),
  shmupformer: project('shmupformer', 9),
  float: project('float', 5),
  birdhouse: project('birdhouse', 7),
  fate: project('fate', 7),
  familyboard: {
    cover: 'loops/familyboard.webp',
    gallery: [
      ...['today', 'photos', 'books', 'wishes'].map((name) => 'work/familyboard/' + name + '.webp'),
      ...project('familyboard', 9).gallery,
    ],
  },
  venom: project('venom', 7),
  gate: project('gate', 6),
}

export const personal = {
  portrait: 'work/about/portrait.webp',
  climbing: 'work/about/climbing.webp',
  boxing: 'work/about/boxing.webp',
}

export const clips = [
  'liftwell',
  'zhulong',
  'tidebound',
  'realityeater',
  'monolith',
  'shmupformer',
  'tinyescape',
  'familyboard',
]
export const clipUrl = (id: string) => 'loops/' + id + '.mp4' + (id === 'familyboard' ? '?v=2' : '')
export const poster = (id: string) => (clips.includes(id) ? 'loops/' + id + '.webp' : media[id].cover)

export const models = ['nasa', 'float', 'birdhouse', 'venom']
