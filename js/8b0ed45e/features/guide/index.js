/* 购房流程与费用：固定内容，只处理顶栏链接。 */
import { $ } from '../../core/dom.js'
import { EMPTY, filters, inList, setFilter } from '../../core/filters.js'
import { clicks } from '../../core/hub.js'

clicks('go', (el, e) => {
  e.preventDefault()
  if (filters.ids || inList()) setFilter({ ...EMPTY })
  $(el.dataset.go).scrollIntoView()
})
