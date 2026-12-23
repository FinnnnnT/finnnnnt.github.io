import { people, pages, types, categories, load, save, photo, sample } from './data.js'
import { landscape } from './scene.js'

const $ = (sel) => document.querySelector(sel)
const state = await load()
const modal = $('#modal')
const weather = []
const t = (en, zh) => (state.lang === 'en' ? en : zh)
const text = (v) =>
  Array.isArray(v)
    ? t(...v)
    : String(v ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
const icon = (name) =>
  `<svg aria-hidden="true" class="icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><use href="./icons.svg#${name}"/></svg>`
const counterpart = (by) => (by === 'mom' ? 'finn' : 'mom')
const who = (id) => text(people[id].name)
const avatar = (id) =>
  `<span aria-hidden="true" class="avatar ${id}">${id === 'mom' ? 'M' : 'F'}</span>`
const pageName = (id) => t(...pages[id].slice(1))
const page = () => (Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'today')
const localTime = (id = state.person, time = Date.now(), opts = {}) =>
  new Intl.DateTimeFormat(t('en-US', 'zh-CN'), { timeZone: people[id].zone, ...opts }).format(time)
const stamp = (time) => localTime(state.person, time, { hour: 'numeric', minute: '2-digit' })
const shortDate = (time) => localTime(state.person, time, { month: 'short', day: 'numeric' })
const hour = (id) => Number(localTime(id, undefined, { hour: '2-digit', hourCycle: 'h23' }))
const heading = () => {
  const h = hour(state.person)
  const greeting =
    h < 12
      ? t('Good morning', '早上好')
      : h < 18
        ? t('Good afternoon', '下午好')
        : t('Good evening', '晚上好')
  return page() === 'today'
    ? greeting + t(', ', '，') + who(state.person) + t('.', '。')
    : {
        photos: t('Our photos', '我们的相册'),
        books: t('Our bookshelf', '我们的书架'),
        wishes: t('Our wish list', '我们的心愿'),
      }[page()]
}
const newLabel = () =>
  ({
    photos: t('Add photos', '添加照片'),
    books: t('Add book', '添加书籍'),
    wishes: t('Add wish', '添加心愿'),
  })[page()]
let toastTimer
function notice(message) {
  clearTimeout(toastTimer)
  $('#toast').textContent = message
  toastTimer = setTimeout(() => ($('#toast').textContent = ''), 2800)
}
function sync(alert = false) {
  if (alert) state.unread[counterpart(state.person)] = true
  save(state).catch(() =>
    notice(t('Storage unavailable. Changes are temporary.', '本地存储不可用。更改为临时保存。')),
  )
}
function show(title, body, wide = false) {
  modal.className = wide ? 'wide' : ''
  modal.innerHTML = `<div class="bar"><h2 id="dialog-title">${title}</h2><button class="round" data-close aria-label="${t('Close', '关闭')}">${icon('X')}</button></div>${body}`
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function render() {
  document.documentElement.lang = t('en', 'zh-CN')
  const active = page()
  const date = localTime(state.person, undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  const today = active === 'today'
  const draft = $('#message')?.value
  $('#masthead').innerHTML = `<div class="wrap">
  <a class="brand" href="#today"><img src="./mark.svg" alt="">FamilyBoard</a>
  <nav>${Object.keys(pages)
    .map(
      (id) =>
        `<a data-page="${id}" href="#${id}" ${id === active ? 'aria-current="page"' : ''}>${icon(pages[id][0])}${pageName(id)}</a>`,
    )
    .join('')}</nav>
  <div class="profiles"><button id="locale">${t('中文', 'EN')}</button>
   ${Object.keys(people)
     .map(
       (id) =>
         `<button data-person="${id}" aria-pressed="${state.person === id}">${avatar(id)}${who(id)}${state.unread[id] ? '<i class="dot"></i>' : ''}</button>`,
     )
     .join('')}
  </div></div>`
  $('#main').innerHTML = `<div class="wrap">
 <div class="bar heading"><h1>${heading()}</h1>
 ${today ? `<span class="date">${icon('CalendarDays')} ${date}</span>` : `<div class="row"><button id="chat-open" class="secondary">${icon('MessageCircle')}${t('Messages', '留言')}</button><button class="primary" id="new-item">${icon('Plus')}${newLabel()}</button></div>`}
 </div>${
   today
     ? `<div id="clocks"></div><section class="dash">
 <section class="box chat">${chat()}</section>
 <div class="rail"><section class="box reminders">
 <div class="bar"><h2>${t('Reminders', '暖心提醒')}</h2><button id="remind" class="link">${icon('Plus')} ${t('Remind', '提醒')}</button></div>
 <div class="reminder-list">${state.reminders.map(reminder).join('')}</div></section>
 <section class="box recent"><div class="bar"><h2>${t('Recent photos', '最近照片')}</h2><a class="link" href="#photos">${t('View all', '全部')} ${icon('ArrowRight')}</a></div>
 <div class="thumbs">${state.photos
   .slice(0, 3)
   .map((v, i) => `<button data-photo="${i}"><img src="${v.src}" alt="${text(v.title)}"></button>`)
   .join('')}</div></section></div>
 </section>`
     : collection(active)
 }</div>`
  $('#credits').innerHTML =
    `<div class="wrap"><span>${icon('ShieldCheck')} ${t('Local demo · Changes stay in this browser.', '本地演示 · 更改仅保存在此浏览器中。')}<button id="reset">${t('Reset demo', '重置演示')}</button></span><a href="https://open-meteo.com/" target="_blank" rel="noopener">${t('Weather by Open-Meteo', '天气来自 Open-Meteo')} ${icon('ArrowUpRight')}</a></div>`
  if (today) {
    clocks()
    if (draft) $('#message').value = draft
    scrollChat()
  }
}
function clocks() {
  if (!$('#clocks')) return
  const diff = (hour('mom') - hour('finn') + 24) % 24
  $('#clocks').innerHTML =
    Object.entries(people)
      .map(([id, person], i) => {
        const h = hour(id)
        const night = h < 6 || h >= 18
        const info = weather[i]
        const code = info?.weather_code
        const condition =
          code >= 95
            ? 'CloudLightning'
            : code >= 71 && code <= 77
              ? 'CloudSnow'
              : code >= 51
                ? 'CloudRain'
                : code >= 45
                  ? 'CloudFog'
                  : code >= 3
                    ? 'Cloud'
                    : code > 0
                      ? night
                        ? 'CloudMoon'
                        : 'CloudSun'
                      : night
                        ? 'Moon'
                        : 'Sun'
        return `<article class="city ${night ? 'night' : ''}">${landscape(id, night)}<div>
 <b>${text(person.city)}<span>·</span>${who(id)}</b>
 <time>${t((h % 12 || 12) + ':' + localTime(id, undefined, { minute: '2-digit' }).padStart(2, '0'), localTime(id, undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }))} <small>${t(h < 12 ? 'AM' : 'PM', '')}</small></time>
 <span class="weather">${icon(condition)} ${info ? Math.round(info.temperature_2m) + '°C · ' : ''}${localTime(id, undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
 </div></article>`
      })
      .join('') + `<span class="diff">+${diff}h</span>`
}
async function forecast() {
  try {
    const res = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=41.824,29.8683&longitude=-71.412,121.55&current=temperature_2m,weather_code',
    )
    if (!res.ok) return
    const data = await res.json()
    weather.splice(0, 2, ...data.map((item) => item.current))
    clocks()
  } catch {
    /* Offline clocks retain the date and day/night indicator. */
  }
}
function scrollChat() {
  const log = $('.thread')
  if (!log) return
  const bottom = () => {
    log.scrollTop = log.scrollHeight
  }
  bottom()
  for (const photo of log.querySelectorAll('img')) {
    if (!photo.complete) photo.addEventListener('load', bottom, { once: true })
  }
}
function chat(dialog = false) {
  const alias = counterpart(state.person)
  return `${dialog ? '' : `<div class="bar"><h2>${t('Messages', '留言')}</h2><button class="link" id="draw">${icon('PenLine')} ${t('Draw', '画一画')}</button></div>`}
 <div class="thread" role="log">${state.messages
   .map((m, i) => {
     const mine = m.by === state.person
     return `<article class="msg ${mine ? 'mine' : ''}">${avatar(m.by)}
 <div><small>${who(m.by)} <time>${shortDate(m.time) === shortDate() ? stamp(m.time) : shortDate(m.time)}</time></small>
 <button type="button" data-msg="${i}" title="${t('Open message', '打开留言')}">
 ${m.src ? `<img class="${m.doodle ? 'doodle' : ''}" src="${m.src}" alt="${t('Attachment', '附件')}">` : ''}${text(m.text)}
 ${m.hearts?.length ? `<i class="badge">♥ ${m.hearts.length}</i>` : ''}</button></div></article>`
   })
   .join('')}</div>
 <form id="compose" class="composer"><button id="attach" type="button" aria-label="${t('Send a photo', '发送照片')}">${icon('ImagePlus')}</button>
 <input type="file" id="file" accept="image/png,image/jpeg,image/webp" hidden>
 <input id="message" autocomplete="off" required maxlength="800" placeholder="${t('Write to ' + who(alias) + '…', '给' + who(alias) + '留言…')}">
 <button id="emoji" type="button" aria-label="${t('Emoji', '表情')}">${icon('Smile')}</button>
 <button id="send" class="primary" aria-label="${t('Send', '发送')}">${icon('Send')}</button></form>`
}
function reminder(item, i) {
  return `<button data-complete="${i}" aria-pressed="${!!item.done}">
 <span class="type ${item.kind}">${icon(types[item.kind][0])}</span><div><strong>${text(item.text) || t(...types[item.kind].slice(1))}</strong><small>${who(item.by)} → ${who(counterpart(item.by))} · ${shortDate(item.time) === shortDate() ? stamp(item.time) : shortDate(item.time)}</small></div>${icon(item.done ? 'CircleCheck' : 'Circle')}</button>`
}
function openReminder() {
  show(
    t('Remind ', '提醒') + who(counterpart(state.person)),
    `<div class="presets">
 ${Object.entries(types)
   .slice(0, 3)
   .map(
     ([id, [name, en, zh]]) =>
       `<button data-reminder="${id}"><span class="type ${id}">${icon(name)}</span>${t(en, zh)}${icon('ArrowRight')}</button>`,
   )
   .join('')}</div>
 <form id="custom" class="row"><input name="note" placeholder="${t('Write your own…', '写个提醒…')}" required maxlength="80"><button class="primary">${t('Send', '发送')}</button></form>`,
  )
}
function addReminder(kind, note) {
  state.reminders.unshift({ kind, time: Date.now(), by: state.person, text: note })
  modal.close()
  sync(true)
  render()
  notice(t('Reminder added for ', '已添加提醒给') + who(counterpart(state.person)))
}
function message(entry) {
  state.messages.push({ by: state.person, time: Date.now(), ...entry })
  sync(true)
  if (modal.open && modal.querySelector('#compose'))
    modal.querySelector('section').innerHTML = chat(true)
  else {
    modal.close()
    render()
  }
  scrollChat()
  if (!entry.src) $('#message').focus()
}

function cover(item) {
  if (item.src) return `<img class="cover" src="${item.src}" alt="${text(item.title)}">`
  const art = [
    '<circle cx="60" cy="52" r="27"/><circle cx="76" cy="29" r="10"/><path d="M17 30l7 7m-7 0 7-7M80 72l9 9m0-9-9 9M40 10v10m-5-5h10"/>',
    '<path d="M12 90V10h36v80h23V10h36v80zM12 48h95"/>',
    '<path d="M60 96V13Q1 53 60 66Q120 53 60 13M60 96Q0 91 12 51Q50 56 60 96Q120 91 108 51Q70 56 60 96"/>',
    '<path d="M26 90V45a34 34 0 0 1 68 0v45H26M26 76l19-21 12 17 17-26 20 28"/><circle cx="54" cy="40" r="7"/>',
  ]
  return `<div class="cover book-${item.cover}"><strong>${text(item.title)}</strong><svg viewBox="0 0 120 100" stroke="currentColor" stroke-width="2.5" fill="none">${art[item.cover]}</svg><span>${text(item.author)}</span></div>`
}
function visual(kind, v) {
  if (kind === 'photos' || kind === 'messages')
    return v.src
      ? `<img class="picture" src="${v.src}" alt="${text(v.title) || t('Attachment', '附件')}">`
      : ''
  if (kind === 'books') return `<div class="book-back b${v.cover}">${cover(v)}</div>`
  return `<div class="wish-symbol">${v.symbol}</div>`
}
function wishInfo(v) {
  const date = v.date
    ? new Date(v.date + 'T00:00:00').toLocaleDateString(t('en-US', 'zh-CN'), {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : ''
  return `${text(categories[v.category])} · ${who(v.by)} ${date ? ' · ' + date : ''}`
}
function bookmark(v, person = state.person) {
  return v.bookmarks?.[person] ?? (v.by === person ? v.progress : 0)
}
function progress(v) {
  return ['finn', 'mom']
    .map((id) => {
      const value = bookmark(v, id)
      return `<div class="meter ${id}"><span>${who(id)}</span><progress value="${value}" aria-label="${who(id)}" max="100"></progress>${value}%</div>`
    })
    .join('')
}
function collection(kind) {
  return `<div class="collection ${kind}">${state[kind]
    .map(
      (v, i) => `<button class="card" data-card="${i}">
 ${visual(kind, v)}<div class="caption">
 <strong>${text(v.title)}</strong>
 <span>${kind === 'books' ? text(v.author) + ' · ' + who(v.by) : kind === 'photos' ? who(v.by) + ' · ' + shortDate(v.time) : wishInfo(v)}</span>
 ${kind === 'books' ? progress(v) : ''}</div>
 ${kind === 'wishes' ? `<em>${v.done ? t('Completed', '已完成') : t('Planned', '计划中')}</em>` : ''}
 ${kind === 'photos' ? `<i class="heart ${v.hearts.length ? 'on' : ''}">${icon('Heart')}</i>` : kind === 'wishes' ? icon('ChevronRight') : ''}</button>`,
    )
    .join('')}</div>`
}
const symbols = ['🍵', '🌱', '✈️', '📷', '🌸', '🏡', '🎂', '🎨', '📚', '🍜']
function newItem() {
  const kind = page()
  const title = t('Title', '标题')
  const upload = `<label>${kind === 'books' ? t('Cover (optional)', '封面（选填）') : t('Choose photos', '选择图片')}<input type="file" name="images" accept="image/png,image/jpeg,image/webp" ${kind === 'photos' ? 'multiple required' : ''}></label>`
  show(
    newLabel(),
    `<form id="new">
 ${kind === 'photos' ? upload : ''}
 <label>${kind === 'photos' ? t('Caption (optional)', '描述（选填）') : title}<input id="${kind === 'wishes' ? 'wish' : 'item'}-title" name="title" maxlength="80" ${kind === 'photos' ? '' : 'required'}></label>
 ${kind === 'books' ? `<label>${t('Author', '作者')}<input name="author" maxlength="60" required></label>${upload}` : ''}
 ${
   kind === 'wishes'
     ? `<label>${t('Category', '分类')}<select id="wish-category" name="category">${Object.keys(
         categories,
       )
         .map((k) => `<option value="${k}">${text(categories[k])}</option>`)
         .join('')}</select></label>
 <label>${t('Target date (optional)', '目标日期（选填）')}<input id="wish-date" name="date" type="date"></label>
 <div class="symbols">${symbols.map((v, i) => `<label><input type="radio" name="symbol" value="${v}" ${i ? '' : 'checked'}><span>${v}</span></label>`).join('')}</div>`
     : ''
 }
 <button class="primary" id="save">${t('Save', '保存')}</button></form>`,
  )
}
async function addItem(form) {
  const data = new FormData(form)
  const kind = page()
  const by = state.person
  const title = data.get('title').trim()
  if (!title && kind !== 'photos') return
  const file = data.get('images')
  const items = []
  if (kind === 'wishes')
    items.push({
      by,
      title,
      date: data.get('date'),
      category: data.get('category'),
      symbol: data.get('symbol'),
    })
  if (kind === 'books')
    items.push({
      by,
      title,
      author: data.get('author').trim(),
      src: file?.size ? await photo(file) : '',
      progress: 0,
      cover: state.books.length % 4,
    })
  if (kind === 'photos') {
    for (const f of data.getAll('images'))
      items.push({
        by,
        title: title || ['New photo', '新照片'],
        time: Date.now(),
        hearts: [],
        src: await photo(f),
      })
  }
  if (!form.isConnected || !modal.open) return
  state[kind].unshift(...items)
  sync(true)
  modal.close()
  render()
}
let selection
function detail(kind, index) {
  const v = state[kind][index]
  selection = { kind, index, v }
  const liked = v.hearts?.includes(state.person)
  const isMsg = kind === 'messages'
  show(
    isMsg ? who(v.by) : text(v.title),
    `<div class="detail">${visual(kind, v)}
 ${
   kind === 'books'
     ? `<form id="read"><label>${text(v.author)} · ${who(state.person)}<div class="row">
 <input type="range" min="0" max="100" value="${bookmark(v)}" id="book-progress"><output>${bookmark(v)}%</output>
 <button class="primary" id="update-progress">${t('Update', '更新')}</button></div></label></form>`
     : ''
 }
 ${isMsg ? `<p>${text(v.text)}</p>` : ''}
 <div class="bar"><span>${kind === 'wishes' ? wishInfo(v) : who(v.by) + (v.time ? ' · ' + shortDate(v.time) : '')}</span>
 <div class="row"><button class="round" id="discard" aria-label="${t('Delete', '删除')}">${icon('Trash2')}</button><button class="round" id="react" aria-label="${t('React', '表情回应')}">${icon('Smile')}</button><button class="secondary" aria-label="${t('Like', '喜欢')}" data-action="heart" aria-pressed="${!!liked}">${icon('Heart')} ${v.hearts?.length || 0}</button></div></div>
 <div id="reactions" class="row" hidden>${['😊', '👍', '🌷', '👏', '🥰'].map((s) => `<button data-symbol="${s}">${s}</button>`).join('')}</div>
 ${Object.entries(v.reactions || {})
   .map(([by, s]) => `<span>${who(by)} ${s}</span>`)
   .join('')}
 ${kind === 'wishes' ? `<button class="primary" id="complete">${icon(v.done ? 'Undo2' : 'Check')}${v.done ? t('Reopen wish', '重新开启') : t('Mark complete', '标记完成')}</button>` : ''}
 ${
   isMsg
     ? ''
     : `<div class="comments">${(v.comments || []).map((c) => `<p><b>${who(c.by)}</b> ${text(c.text)}</p>`).join('')}</div>
 <form id="respond" class="row"><input id="comment" required maxlength="400" autocomplete="off" placeholder="${t('Add a comment…', '发表评论…')}"><button id="comment-send" class="primary" aria-label="${t('Post comment', '发送评论')}">${icon('Send')}</button></form>`
 }</div>`,
    true,
  )
}
function updateDetail() {
  sync(true)
  const { kind, index } = selection
  const draft = $('#comment')?.value
  const previous = $('#book-progress')?.value
  render()
  detail(kind, index)
  if (previous) {
    $('#book-progress').value = previous
    $('output').value = previous + '%'
  }
  if (draft) $('#comment').value = draft
  if ($('.comments')) $('.comments').scrollTop = $('.comments').scrollHeight
}
function draw() {
  show(
    t('Draw a note', '画一画'),
    `<canvas id="sketch" width="840" height="540"></canvas>
 <div class="bar"><div class="row">${['#185546', '#cd5939', '#e4a637', '#315d94'].map((color, i) => `<button class="ink" aria-pressed="${!i}" data-ink="${color}" style="background:${color}" aria-label="${t('Ink ', '颜色 ') + i}"></button>`).join('')}
 <button class="round" id="clear" aria-label="${t('Clear', '清空')}">${icon('Eraser')}</button></div>
 <button class="primary" disabled id="draw-send">${t('Send', '发送')}</button></div>`,
  )
  const canvas = $('#sketch')
  const ctx = canvas.getContext('2d')
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 7
  ctx.strokeStyle = '#185546'
  const clear = () => {
    ctx.fillStyle = '#fcf7ec'
    ctx.fillRect(0, 0, 840, 540)
    $('#draw-send').disabled = true
  }
  clear()
  $('#clear').onclick = clear
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    ctx.beginPath()
    stroke(e)
  }
  function stroke(e) {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    ctx.lineTo((e.offsetX * 840) / canvas.clientWidth, (e.offsetY * 540) / canvas.clientHeight)
    ctx.stroke()
    $('#draw-send').disabled = false
  }
  canvas.onpointermove = stroke
  modal.querySelectorAll('.ink').forEach(
    (b) =>
      (b.onclick = () => {
        modal.querySelector('.ink[aria-pressed=true]').setAttribute('aria-pressed', false)
        b.setAttribute('aria-pressed', true)
        ctx.strokeStyle = b.dataset.ink
      }),
  )
  $('#draw-send').onclick = () => message({ src: canvas.toDataURL(), doodle: true })
}

function confirmRemoval(all) {
  show(
    all ? t('Reset this demo?', '重置本地演示？') : t('Delete this item?', '删除此条内容？'),
    `<p>${all ? t('Your local changes will be cleared and the sample journal restored.', '这将清除所有本地更改并还原演示数据。') : t('This cannot be undone.', '删除后无法恢复。')}</p><br><button class="primary" id="confirm">${t('Confirm', '确认')}</button>`,
  )
  $('#confirm').onclick = () => {
    if (all) {
      Object.assign(state, sample())
      if ($('#message')) $('#message').value = ''
    } else state[selection.kind].splice(selection.index, 1)
    modal.close()
    sync()
    render()
  }
}
const clicks = {
  reset() {
    confirmRemoval(true)
  },
  discard() {
    confirmRemoval(false)
  },
  react() {
    $('#reactions').hidden = !$('#reactions').hidden
  },
  locale() {
    state.lang = t('zh', 'en')
    sync()
    render()
  },
  'chat-open'() {
    show(t('Messages', '留言'), `<section class="chat">${chat(true)}</section>`, true)
    scrollChat()
  },
  draw,
  remind: openReminder,
  'new-item': newItem,
  attach() {
    $('#file').click()
  },
  emoji() {
    const old = $('.emojis')
    if (old) return old.remove()
    $('#compose').insertAdjacentHTML(
      'beforeend',
      `<div class="emojis">${['😊', '🥰', '👍', '❤️', '☕', '🍜', '🌹', '🎂'].map((c) => `<button type="button" data-emoji="${c}">${c}</button>`).join('')}</div>`,
    )
  },
  complete() {
    selection.v.done = !selection.v.done
    updateDetail()
  },
}
document.addEventListener('click', (event) => {
  const b = event.target.closest('button')
  if (!b) return
  if (Object.hasOwn(clicks, b.id)) return clicks[b.id]()
  const d = b.dataset
  if ('close' in d) return modal.close()
  if (d.person) {
    state.person = d.person
    state.unread[d.person] = false
    if ($('#message')) $('#message').value = ''
    sync()
    return render()
  }
  if (d.reminder) return addReminder(d.reminder)
  if ('complete' in d) {
    const item = state.reminders[d.complete]
    item.done = !item.done
    sync(true)
    const top = $('.reminder-list').scrollTop
    b.outerHTML = reminder(item, d.complete)
    $('.reminder-list').scrollTop = top
  }
  if (d.emoji) {
    const m = $('#message')
    if (m.value.length < 798) m.value += d.emoji
    $('.emojis').remove()
    return m.focus()
  }
  if ('photo' in d) return detail('photos', d.photo)
  if ('msg' in d) return detail('messages', d.msg)
  if ('card' in d) return detail(page(), d.card)
  if (d.symbol) {
    const map = (selection.v.reactions ??= {})
    if (map[state.person] === d.symbol) delete map[state.person]
    else map[state.person] = d.symbol
    return updateDetail()
  }
  if (d.action === 'heart') {
    const v = selection.v
    const likes = new Set(v.hearts)
    if (!likes.delete(state.person)) likes.add(state.person)
    v.hearts = [...likes]
    updateDetail()
  }
})
function badFile() {
  notice(t('Choose a readable JPG, PNG or WebP file.', '请选择可读取的 JPG、PNG 或 WebP 图片。'))
}
document.addEventListener('submit', async (e) => {
  e.preventDefault()
  const form = e.target
  switch (form.id) {
    case 'compose': {
      const value = $('#message').value.trim()
      if (!value) return
      $('#message').value = ''
      return message({ text: value })
    }
    case 'custom': {
      const value = form.elements.note.value.trim()
      if (value) addReminder('other', value)
      return
    }
    case 'new':
      form.querySelector('button').disabled = true
      try {
        await addItem(form)
      } catch {
        badFile()
      } finally {
        form.querySelector('button').disabled = false
      }
      return
    case 'respond': {
      const value = $('#comment').value.trim()
      if (!value) return
      $('#comment').value = ''
      ;(selection.v.comments ??= []).push({ text: value, by: state.person })
      return updateDetail()
    }
    case 'read':
      ;(selection.v.bookmarks ??= {})[state.person] = Number($('#book-progress').value)
      updateDetail()
      modal.close()
  }
})
document.addEventListener('change', async (e) => {
  if (e.target.id === 'file' && e.target.files.length) {
    try {
      const src = await photo(e.target.files[0])
      if (e.target.isConnected) message({ src })
    } catch {
      badFile()
    }
  }
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'book-progress') $('output').value = e.target.value + '%'
})
window.addEventListener('hashchange', () => {
  modal.close()
  render()
  window.scrollTo(0, 0)
})
modal.addEventListener('close', () => {
  if (!modal.open) {
    modal.replaceChildren()
    selection = null
  }
})
modal.addEventListener('click', (e) => {
  if (e.target !== modal) return
  const box = modal.getBoundingClientRect()
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    modal.close()
})
render()
sync()
forecast()
setInterval(forecast, 30 * 60 * 1000)
let lastMinute
setInterval(() => {
  const now = new Date().getMinutes()
  if (lastMinute === now) return
  lastMinute = now
  clocks()
  if (page() === 'today') {
    $('h1').textContent = heading()
    $('.date').innerHTML =
      icon('CalendarDays') +
      localTime(state.person, undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  }
}, 1000)
