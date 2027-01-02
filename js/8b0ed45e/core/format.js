/* 房源怎么变成文字：价格、交通、翻新、房龄、户型。只做换算，不碰页面。 */
import { JPY_TO_RMB } from './config.js'

export const num = (n, digits = 0) => n.toLocaleString('zh-CN', { maximumFractionDigits: digits })
export const placeOf = h => { const [pref, ...rest] = (h.area || '').split(' · '); return { pref, city: rest.join(' ') } }
export const yen = h => num(h.price / 10000, 2)
export const yenUnit = h => h.kind === '租' ? '万日元/月' : '万日元'
export const rmb = h => h.kind === '租' ? `≈ ${num(h.price * JPY_TO_RMB)}元人民币` : `≈ ${num(h.price * JPY_TO_RMB / 10000)}万人民币`
export const access = h => h.bus ? `巴士 ${h.bus} 分钟` : h.walk != null ? `步行 ${h.walk} 分钟` : ''
export const dateText = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? `${+m[1]} 年 ${+m[2]} 月 ${+m[3]} 日` : '' }

export function reno(h) {
  const raw = h.renovation || ''
  const stage = raw.startsWith('内装已完成') ? 'done' : raw.startsWith('翻新施工中') ? 'doing' : raw.startsWith('待翻新') ? 'todo' : ''
  if (!stage) return raw ? { stage, name: raw, due: '' } : null
  const m = /\((\d\d)\/(\d\d)预计完工\)/.exec(raw)
  const late = m && stage !== 'done' && dueDate(h, +m[1], +m[2]) < today()
  return {
    stage, late, name: { done: '内装已完成', doing: '翻新施工中', todo: '待翻新' }[stage],
    due: m && stage !== 'done' ? (late ? `原定 ${+m[1]} 月 ${+m[2]} 日完工，日期已过` : `预计 ${+m[1]} 月 ${+m[2]} 日完工`) : '',
  }
}
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }
const parseDay = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null }
export const daysOld = h => { const d = parseDay(h.asof); return d ? Math.round((today() - d) / 864e5) : 0 }
// 来源只写月日。取离资料日期最近的那一年，跨年才不会算错。
function dueDate(h, month, day) {
  const base = parseDay(h.asof) || today()
  return [-1, 0, 1].map(n => new Date(base.getFullYear() + n, month - 1, day)).sort((a, b) => Math.abs(a - base) - Math.abs(b - base))[0]
}
// 新耐震标准从 1981 年 6 月的建筑确认开始适用，完工年份会晚一些。
export const quake = h => !h.built || h.built >= 1984 ? '' : h.built <= 1981 ? '很可能按旧耐震标准建造，贷款和保险条件请先确认' : '耐震标准更替期的建筑，请确认适用新标准还是旧标准'

export function explainLayout(layout) {
  const m = /^(\d+)(S?)(LDK|DK|K|R)/.exec(layout || '')
  if (!m) return ''
  const parts = [`${m[1]} 间居室`, { LDK: '客厅餐厅厨房一体', DK: '餐厅厨房一体', K: '独立厨房', R: '开间' }[m[3]]]
  if (m[2]) parts.push('储物间（S）')
  const extras = layout.split('+').slice(1)
  if (extras.some(x => /^\d?W(IC)?$/.test(x))) parts.push('步入式衣帽间（W）')
  if (extras.includes('SIC')) parts.push('步入式鞋柜（SIC）')
  return parts.join('、')
}
export const ageOf = h => h.built && h.asof ? parseInt(h.asof) - h.built : -1
export const priceLabel = h => `${yen(h)} ${yenUnit(h)}`
export const prefName = v => v === '东京' ? '东京都' : v + '县'
export const range = (v, unit) => { const [low, high] = v.split('-'); return !low ? `${num(+high)}${unit}以下` : !high ? `${num(+low)}${unit}以上` : `${num(+low)}–${num(+high)}${unit}` }
