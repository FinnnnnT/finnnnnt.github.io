export const people = {
  finn: { city: ['Providence', '普罗维登斯'], name: ['Finn', '小唐'], zone: 'America/New_York' },
  mom: { city: ['Ningbo', '宁波'], name: ['Mom', '妈妈'], zone: 'Asia/Shanghai' },
}
export const pages = {
  today: ['House', 'Today', '今天'],
  photos: ['Images', 'Photos', '相册'],
  books: ['BookOpen', 'Reading', '阅读'],
  wishes: ['Heart', 'Wishes', '心愿'],
}
export const types = {
  water: ['Droplet', 'Drink some water', '喝点水'],
  move: ['Dumbbell', 'Take a walk', '散散步'],
  pill: ['Pill', 'Take your medicine', '记得吃药'],
  other: ['Bell', 'Custom reminder', '自定义提醒'],
}
export const categories = {
  travel: ['Travel', '旅行'],
  life: ['Life', '生活'],
  learning: ['Learning', '学习'],
  health: ['Health', '健康'],
  other: ['Other', '其他'],
}
export function sample() {
  const now = Date.now()
  const minutesAgo = (n) => now - 60000 * n
  return {
    photos: [
      ['6', 'mom', 'A little taste of home', '家的味道'],
      ['3', 'finn', 'Just before sunrise', '日出之前'],
      ['1', 'mom', 'My new neighbor', '我的新邻居'],
      ['5', 'mom', 'From the garden', '花园里的玫瑰'],
      ['7', 'finn', 'An afternoon by the sea', '午后的海边'],
      ['4', 'finn', 'Sunday coffee', '周日咖啡'],
    ].map(([file, by, en, zh], i) => ({
      by,
      src: './' + file + '.webp',
      title: [en, zh],
      time: minutesAgo(i ? 1440 * i : 22),
      hearts: i === 1 ? ['mom'] : [],
    })),
    messages: [
      {
        by: 'mom',
        time: minutesAgo(22),
        src: './6.webp',
        text: ['Look what I made for dinner!', '看我晚餐做了什么！'],
      },
      {
        by: 'finn',
        time: minutesAgo(8),
        text: ['I miss your dumplings. Save a few for me?', '好想吃你包的饺子，给我留几个？'],
      },
      {
        by: 'mom',
        time: minutesAgo(2),
        text: ['Of course. Let’s make them together on Sunday.', '当然好。周日我们一起包吧。'],
      },
    ],
    books: [
      ['mom', 'The Little Prince', 'Antoine de Saint-Exupéry', 68, 0],
      ['finn', 'The Design of Everyday Things', 'Don Norman', 42, 1],
      ['mom', 'Little Women', 'Louisa May Alcott', 93, 2],
      ['finn', 'A Room with a View', 'E. M. Forster', 24, 3],
    ].map(([by, title, author, progress, cover]) => ({ by, title, author, progress, cover })),
    wishes: [
      {
        by: 'finn',
        title: ['Visit the tea fields together', '一起去茶园'],
        symbol: '🍵',
        category: 'travel',
      },
      {
        by: 'mom',
        title: ['Make a family recipe book', '做一本家庭食谱'],
        symbol: '🥟',
        category: 'life',
      },
      {
        by: 'finn',
        title: ['Teach Mom how to use my camera', '教妈妈使用相机'],
        symbol: '📷',
        category: 'learning',
      },
      {
        by: 'mom',
        title: ['Plant roses on the balcony', '在阳台种玫瑰'],
        symbol: '🌹',
        category: 'life',
        done: true,
      },
    ],
    reminders: [
      { by: 'mom', kind: 'water', time: minutesAgo(3) },
      { by: 'finn', kind: 'move', done: true, time: minutesAgo(87) },
    ],
    person: 'finn',
    lang: 'en',
    unread: {},
  }
}

// Keep a single coherent snapshot including the downsized local photos.
let db
export async function load() {
  try {
    db = await new Promise((resolve, reject) => {
      const open = indexedDB.open('familyboard-demo', 1)
      open.onupgradeneeded = () => open.result.createObjectStore('journal')
      open.onsuccess = () => resolve(open.result)
      open.onerror = open.onblocked = () => reject(open.error)
    })
    return await new Promise((resolve, reject) => {
      const query = db.transaction('journal').objectStore('journal').get('data')
      query.onsuccess = () => resolve(query.result ?? sample())
      query.onerror = () => reject(query.error)
    })
  } catch {
    return sample()
  }
}
export async function save(data) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('journal', 'readwrite')
    tx.objectStore('journal').put(data, 'data')
    tx.oncomplete = () => resolve()
    tx.onabort = tx.onerror = () => reject(tx.error)
  })
}
export async function photo(file) {
  const img = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 1440 / Math.max(img.width, img.height))
  canvas.width = Math.max(1, Math.round(scale * img.width))
  canvas.height = Math.max(1, Math.round(scale * img.height))
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  img.close()
  return canvas.toDataURL('image/jpeg', 0.87)
}
