/* 已选条件怎么显示，以及筛选按钮的分组。加筛选条件时改这里和 core/rules.js。 */
import { KIND } from '../../core/config.js'
import { filters, listOf, OPTIONS } from '../../core/filters.js'
import { prefName, range } from '../../core/format.js'
import { railName } from '../../core/places.js'

// 按钮：[名称, 管哪些条件]
export const CHIPS = { rail: ['沿线', ['rail', 'station']], area: ['区域', ['pref', 'city']], price: ['价格', ['price']], size: ['面积', ['size']], age: ['房龄', ['age']], more: ['更多', ['rooms', 'walk', 'reno']] }
// 价格写成“下限-上限”，单位万日元，空着就是不限。
export const BUDGETS = { 售: ['-3000', '3000-4000', '4000-5000', '5000-6000', '6000-8000', '8000-'], 租: ['-10', '10-15', '15-20', '20-25', '25-30', '30-'] }
export const SIZES = { 售: ['-40', '40-55', '55-70', '70-'], 租: ['-25', '25-40', '40-55', '55-'] }
export const SORT_NAMES = [['', '推荐排序'], ['cheap', '价格从低到高'], ['dear', '价格从高到低'], ['near', '离车站近'], ['large', '面积从大到小']]

const nameOf = (k, v) => (OPTIONS[k].find(o => o[0] === v) || [, v])[1]
const several = list => list[0] + (list.length > 1 ? `等 ${list.length} 个` : '')
export const labelOf = k => ({
  q: () => `“${filters.q}”`, pref: () => several([...listOf('pref').map(prefName), ...listOf('city')]), rail: () => several([...listOf('rail').map(railName), ...listOf('station').map(v => v + '站')]), kind: () => KIND[filters.kind],
  price: () => range(filters.price, '万'),
  rooms: () => filters.rooms.split(',').map(v => v === '4' ? '4+' : v).join('、') + ' 室',
  size: () => range(filters.size, ' m²').replace('²以', '² 以'),
  walk: () => '步行 ' + nameOf('walk', filters.walk),
}[{ city: 'pref', station: 'rail' }[k] || k] || (() => nameOf(k, filters[k])))()
