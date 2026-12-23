import {
  type Console,
  type Context,
  type Game,
  arrow,
  box,
  clamp,
  glow,
  gold,
  ink,
  ivory,
  keySelect,
  layer,
  loadScore,
  poly,
  ribbon,
  saveScore,
  teal,
  text,
} from './display'

const suits = ['♠', '♥', '♣', '♦']
const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const storage = 'ft.blackjack.streak'
type Hand = number[]
function total(hand: Hand) {
  let score = 0,
    ace = false
  for (const card of hand) {
    const rank = (card % 13) + 1
    if (rank === 1) ace = true
    score += Math.min(rank, 10)
  }
  return ace && score <= 11 ? score + 10 : score
}
function table() {
  const c = layer(640, 480)
  box(c, '#062622', 0, 0, 640, 480)
  glow(c, 320, 204, 395, '#227157')
  let seed = 84
  for (let i = 0; i < 26000; i++) {
    seed = (seed * 16807) % 2147483647
    const x = seed % 640,
      y = Math.floor(seed / 640) % 480
    box(c, i % 2 ? '#a2ffe40b' : '#12180e12', x, y, 1, 1)
  }
  c.strokeStyle = '#ffd39377'
  for (const r of [372, 378]) {
    c.beginPath()
    c.ellipse(320, 220, r, r * 0.6, 0, 0, Math.PI * 2)
    c.stroke()
  }
  for (const side of [-1, 1]) {
    const x = 320 + side * 264
    for (const d of [0, 1, 2, 3])
      text(c, suits[d], x + side * (d % 2 ? -10 : 10), 147 + 52 * d, 50, '#f1e4982e')
  }
  return c.canvas
}
function card(c: Context, id: number, x: number, y: number, down: boolean) {
  c.save()
  c.translate(x, y)
  const w = 77,
    h = 104
  function round(x: number, y: number, color: string) {
    c.beginPath()
    c.roundRect(x, y, w, h, 6)
    c.fillStyle = color
    c.fill()
  }
  round(2, 5, '#04231f80')
  round(0, 0, ivory)
  if (down) {
    box(c, '#153448', 4, 4, w - 8, h - 8)
    for (let j = 12; j < 97; j += 13)
      for (let i = 12; i < 70; i += 13) {
        poly(c, '#43647a', i - 5, j, i, j - 5, i + 5, j, i, j + 5)
      }
    poly(c, gold, 38, 15, 66, 52, 38, 89, 10, 52)
    poly(c, '#143145', 38, 20, 62, 52, 38, 84, 14, 52)
    text(c, 'FT', 38, 53, 21, ivory, 'center', 'display')
  } else {
    const suit = Math.floor(id / 13),
      rank = ranks[id % 13]
    const shade = suit % 2 ? '#ad202b' : '#0c2435'
    text(c, rank, 17, 18, 24, shade, 'center', 'serif')
    text(c, suits[suit], 38, 56, 47, shade, 'center', 'serif')
    c.translate(w, h)
    c.rotate(Math.PI)
    text(c, rank, 17, 18, 24, shade, 'center', 'serif')
  }
  c.restore()
}
type Mode = 'dealing' | 'playing' | 'dealer' | 'over'
const actions = ['HIT', 'STAND', 'DOUBLE']
export function blackjack({ c, announce, beep, reduced }: Console): Game {
  const felt = table()
  let deck: Hand = [],
    dealer: Hand = [],
    player: Hand = []
  let mode: Mode = 'dealing',
    choice = 0,
    delay = 0,
    elapsed = 0,
    last: Hand = [],
    result = ''
  let points = 0,
    streak = 0,
    best = loadScore(storage),
    stake = 1
  function reset() {
    dealer = []
    player = []
    deck = Array.from({ length: 52 }, (_, i) => i)
    for (let i = 51; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    choice = delay = 0
    stake = 1
    mode = 'dealing'
    announce(
      'Blackjack. Get close to 21 without going over. H to hit, S to stand, D doubles points for one final card. Dealer stands on 17.',
    )
  }
  function draw(hand: Hand) {
    last = hand
    elapsed = 0
    hand.push(deck.pop()!)
    beep('deal')
  }
  const natural = (hand: Hand) => hand.length === 2 && total(hand) === 21
  function settle() {
    const p = total(player),
      d = total(dealer)
    const delta =
      p > 21
        ? -1
        : natural(player)
          ? natural(dealer)
            ? 0
            : 1.5
          : natural(dealer)
            ? -1
            : d > 21
              ? 1
              : Math.sign(p - d)
    if (delta > 0) {
      streak++
      if (streak > best) {
        best = streak
        saveScore(storage, best)
      }
    } else if (delta < 0) streak = 0
    points += stake * delta
    result =
      delta === 0
        ? 'PUSH'
        : delta === 1.5
          ? 'BLACKJACK'
          : delta < 0
            ? p > 21
              ? 'BUST'
              : 'DEALER WINS'
            : d > 21
              ? 'DEALER BUSTS'
              : 'YOU WIN'
    if (delta) result += '  ' + (delta > 0 ? '+' : '') + delta * stake
    mode = 'over'
    choice = 0
    announce(
      'Dealer ' +
        d +
        ', you ' +
        p +
        '. ' +
        result +
        '. Total ' +
        points +
        ' points. Press Enter for a new hand.',
    )
    beep(delta > 0 ? 'win' : delta === 0 ? 'draw' : 'loss')
  }
  function dealerTurn() {
    mode = 'dealer'
    delay = 0.5
  }
  function prompt() {
    announce(
      'Dealer shows ' +
        total(dealer.slice(0, 1)) +
        '. You have ' +
        total(player) +
        '. Hit, stand' +
        (player.length === 2 ? ' or double.' : '.'),
    )
  }
  function deal(dt: number) {
    elapsed += dt
    if (mode === 'over' || mode === 'playing') return
    delay -= dt
    if (delay > 0) return
    if (mode === 'dealing') {
      if (dealer.length === 2) {
        if (natural(player) || natural(dealer)) dealerTurn()
        else {
          mode = 'playing'
          prompt()
        }
      } else {
        draw(player.length > dealer.length ? dealer : player)
        delay = reduced.matches ? 0.04 : 0.16
      }
    } else if (total(player) > 21 || natural(player) || total(dealer) >= 17) settle()
    else {
      draw(dealer)
      delay = 0.44
    }
  }
  function buttons() {
    return mode === 'over' ? 1 : mode === 'playing' ? (player.length === 2 ? 3 : 2) : 0
  }
  function play(i: number) {
    if (i < 0 || i >= buttons()) return
    if (mode === 'over') {
      reset()
      return
    }
    if (i !== 1) draw(player)
    else beep('press')
    if (i === 2) stake = 2
    if (i !== 0 || total(player) >= 21) dealerTurn()
    else {
      choice = 0
      prompt()
    }
  }
  function renderHand(hand: Hand, y: number, hidden: boolean, label: string) {
    const gap = Math.min(85, 346 / Math.max(1, hand.length - 1))
    const start = 310 - ((hand.length - 1) * gap) / 2 - 38
    const value = total(hidden ? hand.slice(0, 1) : hand)
    text(c, label, 92, y + 30, 17, ivory)
    text(
      c,
      hand.length ? String(value) : '–',
      92,
      y + 67,
      38,
      value > 21 ? '#ff967a' : gold,
      'center',
      'display',
    )
    for (let i = 0; i < hand.length; i++) {
      c.save()
      if (!reduced.matches && last === hand && i === hand.length - 1) {
        const amount = 1 - clamp(elapsed / 0.14, 0, 1)
        c.globalAlpha = 1 - amount
        c.translate(amount * 74, -amount * 47)
      }
      card(c, hand[i], start + i * gap, y, hidden && i === 1)
      c.restore()
    }
  }
  function frame(dt: number) {
    deal(dt)
    c.drawImage(felt, 0, 0)
    const hidden = mode === 'playing' || mode === 'dealing'
    text(c, 'BLACKJACK', 320, 36, 32, gold, 'center', 'display')
    text(c, points + ' PTS', 547, 36, 20, ivory)
    renderHand(dealer, 65, hidden, 'DEALER')
    renderHand(player, 238, false, 'YOU')
    const label =
      mode === 'over'
        ? result
        : mode === 'dealing'
          ? 'DEALING'
          : mode === 'dealer'
            ? 'DEALER TURN'
            : player.length === 2
              ? 'DEALER STANDS ON 17'
              : 'HIT OR STAND?'
    ribbon(c, 145, 184, 350, 40, mode === 'over' ? gold : '#031e20b8')
    text(c, label, 320, 206, 24, mode === 'over' ? ink : ivory, 'center', 'display')
    const count = buttons()
    for (let i = 0; i < count; i++) {
      const x = 320 + (i - count / 2) * 168
      ribbon(c, x, 363, 161, 56, i === choice ? gold : '#021d24')
      text(
        c,
        count === 1 ? 'DEAL' : actions[i],
        x + 80,
        393,
        24,
        i === choice ? ink : ivory,
        'center',
        'display',
      )
    }
    text(
      c,
      count === 3
        ? 'H HIT   S STAND   D DOUBLE (1 CARD)'
        : count === 2
          ? 'H HIT   /   S STAND'
          : 'STREAK ' + streak + '   /   BEST ' + best,
      320,
      443,
      17,
      teal,
    )
  }
  function hit(x: number, y: number) {
    if (y < 355 || y > 426) return -1
    const i = Math.floor((x - 320) / 168 + buttons() / 2)
    return i >= 0 && i < buttons() ? i : -1
  }
  function pick(i: number) {
    if (i >= 0 && choice !== i) {
      choice = i
      beep('hover')
      announce(actions[i])
    }
  }
  reset()
  return {
    get mode() {
      return mode
    },
    get animate() {
      return mode === 'dealing' || mode === 'dealer' || elapsed < 0.18
    },
    frame,
    press(x, y) {
      play(hit(x, y))
    },
    drag(x, y) {
      pick(hit(x, y))
    },
    key(code, down, repeat) {
      const i = ['KeyH', 'KeyS', 'KeyD'].indexOf(code)
      if (!arrow(code) && !keySelect(code) && i < 0) return false
      const count = buttons()
      if (count && down && !repeat) {
        if (arrow(code)) pick((choice + count + arrow(code)) % count)
        else if (i < 0 || mode === 'playing') play(i < 0 ? choice : i)
      }
      return true
    },
  }
}
