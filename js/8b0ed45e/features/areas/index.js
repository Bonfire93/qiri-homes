/* 按区域找：各区域有几套，点一下进入检索。 */
import { $, esc } from '../../core/dom.js'
import { openList } from '../../core/filters.js'
import { placeOf } from '../../core/format.js'
import { clicks, on } from '../../core/hub.js'
import { size, tally } from '../../core/listings.js'

on('listings', () => {
  const groups = {}, areas = Object.entries(tally('area'))
  for (const [area, n] of areas) {
    const { pref, city } = placeOf({ area })
    const key = pref === '东京' ? (city.endsWith('区') ? '东京 23 区' : '东京市部') : pref
    const g = groups[key] ||= { pref, cities: {} }
    g.cities[city] = (g.cities[city] || 0) + n
  }
  const total = g => Object.values(g.cities).reduce((a, b) => a + b)
  const order = ['东京 23 区', '东京市部']
  const list = Object.entries(groups).sort(([x, a], [y, b]) => (order.indexOf(x) + 1 || 9) - (order.indexOf(y) + 1 || 9) || total(b) - total(a))
  $('areas').hidden = !list.length
  $('areas-note').textContent = `${size()} 套房源，分布在 ${areas.length} 个市区`
  $('areas-box').innerHTML = list.map(([name, g], i) => `<details${i ? '' : ' open'}><summary>${esc(name)}<span>${total(g)} 套</span></summary><div>${Object.entries(g.cities).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<button type="button" data-city="${esc(c)}" data-pref="${esc(g.pref)}">${esc(c)}<small>${n}</small></button>`).join('')}</div></details>`).join('')
})
clicks('city', el => openList({ city: el.dataset.city }))
