/* 筛选和排序规则。纯计算：给一套房和一组条件，回答符不符合。加筛选条件从这里开始。 */
import { ageOf, placeOf, reno } from './format.js'
import { loose } from './text.js'

export const split = v => v.split(',').filter(Boolean)
const within = (n, v, unit = 1) => { const [low, high] = v.split('-'); return n >= low * unit && (!high || n < high * unit) }

// 整个都县和单个市区、整条线和单个车站可以混着选，满足任意一个就算。
const area = (h, f) => split(f.pref).includes(placeOf(h).pref) || split(f.city).includes(placeOf(h).city)
// 房源只登记了一条线，但换乘站的房子对经过的每条线都算。
const line = (h, f) => h.rails.some(r => split(f.rail).includes(r)) || split(f.station).includes(h.station)

const TESTS = {
  kind: (h, f) => h.kind === f.kind,
  pref: area, city: area, rail: line, station: line,
  size: (h, f) => within(h.size, f.size),
  price: (h, f) => within(h.price, f.price, 10000),
  rooms: (h, f) => split(f.rooms).includes(String(Math.min(4, parseInt(h.layout)))),
  age: (h, f) => f.age === 'new' ? h.built >= 1984 : ageOf(h) >= 0 && ageOf(h) <= +f.age,
  walk: (h, f) => !h.bus && h.walk != null && h.walk <= +f.walk,
  reno: (h, f) => reno(h)?.stage === f.reno,
  q: (h, f) => f.q.split(/\s+/).map(loose).filter(Boolean).every(w => h.text.includes(w.replace(/(.)站$/, '$1'))),
}
export const KEYS = Object.keys(TESTS)
export const PLACE_KEYS = ['pref', 'city', 'rail', 'station']
// 区域和市区、线路和车站各是一对，放宽时一起放宽。
export const PAIR = { pref: 'city', city: 'pref', rail: 'station', station: 'rail' }
export const matches = (h, filters, ignore = []) => KEYS.every(k => ignore.includes(k) || !filters[k] || TESTS[k](h, filters))

export const SORTS = {
  cheap: (a, b) => a.price - b.price,
  dear: (a, b) => b.price - a.price,
  near: (a, b) => (a.bus ? 1e3 + a.bus : a.walk ?? 1e4) - (b.bus ? 1e3 + b.bus : b.walk ?? 1e4),
  large: (a, b) => b.size - a.size,
}
