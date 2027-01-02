/* 地点名录：线路 → 车站、都县 → 市区，以及它们的中日文叫法。
   完整名单在 data/rail.js；房源里出现名单没有的，补在后面，不会漏掉。 */
import { CITY_TABLE, RAIL_TABLE } from '../data/rail.js'
import { RAIL_ALIAS, RAIL_NAME, READING, STATION_ALIAS } from '../data/place-names.js'
import { placeOf, prefName } from './format.js'
import { loose } from './text.js'

export const railName = v => RAIL_NAME[v] || v
export const RAIL_STOPS = Object.fromEntries(RAIL_TABLE.flatMap(([, groups]) => groups.flatMap(([, lines]) => lines.map(([r, stops]) => [r, stops.split(' ')]))))
let extra = { rails: [], stops: {} }, listed = {}, railAt = {}, directory = []
export function railTree() {
  const tree = RAIL_TABLE.map(([name, groups]) => [name, groups.map(([company, lines]) => [company, lines.map(l => l[0])])])
  if (extra.rails.length) tree.at(-1)[1].push(['其他', extra.rails])
  return tree
}
export const stopsOf = r => [...(RAIL_STOPS[r] || []), ...(extra.stops[r] || [])]
// 载入房源后调用一次：补全名录，并给每套房写上 rails（经过的线路）和 text（可搜索的文字）。
export function indexListings(homes) {
  extra = { rails: [], stops: {} }
  listed = {}
  railAt = {}
  for (const h of homes) {
    const { pref, city } = placeOf(h)
    if (pref) (listed[pref] ||= new Set()).add(city)
    if (!h.rail) continue
    if (h.station) railAt[h.station] ||= h.rail
    if (!RAIL_STOPS[h.rail] && !extra.rails.includes(h.rail)) extra.rails.push(h.rail)
    if (h.station && !stopsOf(h.rail).includes(h.station)) (extra.stops[h.rail] ||= []).push(h.station)
  }
  const through = {}
  for (const [, groups] of railTree()) for (const [, rails] of groups) for (const r of rails) for (const v of stopsOf(r)) (through[v] ||= []).push(r)
  for (const h of homes) h.rails = [...new Set([h.rail, ...(through[h.station] || [])].filter(Boolean))]
  const company = {}
  for (const [name, groups] of railTree()) for (const [c, rails] of groups) for (const r of rails) company[r] = c.startsWith('其他') ? name : c
  const railKeys = r => [r, railName(r), company[r] + r, ...(company[r] === 'JR 东日本' ? ['JR' + r] : []), ...(/Metro|都营/.test(company[r]) ? ['地铁' + r, '地下鉄' + r, 'メトロ' + r] : []), ...(RAIL_ALIAS[r] || '').split(' ')].map(loose).filter(Boolean)
  const stationKeys = v => [v, READING[v] || '', ...(STATION_ALIAS[v] || '').split(' ')].map(loose).filter(Boolean)
  const map = new Map()
  const add = (key, value, name, keys, note) => { const id = key + value, p = map.get(id); p ? (p.notes.add(note)) : map.set(id, { key, value, name, keys: keys(), notes: new Set([note]) }) }
  for (const r in company) {
    add('rail', r, railName(r), () => railKeys(r), company[r])
    for (const v of stopsOf(r)) add('station', v, v + '站', () => stationKeys(v), railName(r))
  }
  const addCity = (pref, city) => add('city', city, city, () => [loose(city), loose(city.replace(/^.+[市郡](?=.+[区町村]$)/, ''))], prefName(pref))
  for (const pref in CITY_TABLE) { add('pref', pref, prefName(pref), () => [loose(pref)], ''); CITY_TABLE[pref].split(' ').forEach(c => addCity(pref, c)) }
  for (const h of homes) {
    const { pref, city } = placeOf(h)
    if (city) addCity(pref, city)
    if (pref) add('pref', pref, prefName(pref), () => [loose(pref)], '')
    if (h.station) add('station', h.station, h.station + '站', () => stationKeys(h.station), '')
    h.text = [h.area, h.layout, '#' + h.id].map(loose).concat(h.rail ? map.get('rail' + h.rail).keys : [], h.station ? map.get('station' + h.station).keys : []).join(' ')
  }
  directory = [...map.values()]
}

// 这些车站在哪条线上：优先用有房源登记的那条
export const railOfStation = stations => stations.map(s => railAt[s]).find(Boolean) || Object.keys(RAIL_STOPS).find(r => stopsOf(r).some(s => stations.includes(s)))
// 搜索联想用的全部地点：{ key, value, name, keys, notes }
export const places = () => directory
export const prefs = () => [...new Set([...Object.keys(CITY_TABLE), ...Object.keys(listed)])]
export const citiesOf = pref => [...new Set([...(CITY_TABLE[pref] || '').split(' '), ...(listed[pref] || [])].filter(Boolean))]
// 有房源的市区属于哪个都县
export const hasListingIn = (pref, city) => !!listed[pref]?.has(city)
export const prefOfListed = test => Object.keys(listed).find(p => [...listed[p]].some(test))
