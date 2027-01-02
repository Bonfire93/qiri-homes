/* 首页：首屏照片、搜索入口、清和精选。 */
import { SITE } from '../../core/config.js'
import { card } from '../../core/card.js'
import { $, esc } from '../../core/dom.js'
import { openList } from '../../core/filters.js'
import { emit, on } from '../../core/hub.js'
import { featured, size } from '../../core/listings.js'

on('listings', () => {
  const { hero, list } = featured(SITE.featured)
  $('hero').classList.toggle('none', !hero)
  $('hero').innerHTML = hero ? `<img src="${esc(hero.large || hero.photo)}" alt="" fetchpriority="high" decoding="async">` : ''
  $('featured').hidden = !list.length
  $('featured-grid').innerHTML = list.map(h => card(h)).join('')
  $('more-all').textContent = `查看全部 ${size()} 套房源`
})
$('home-search').onsubmit = e => { e.preventDefault(); openList() }
// 首页的搜索框点一下就进检索页，直接开始打字。
$('hq').onfocus = () => { openList(); emit('focus-search') }
