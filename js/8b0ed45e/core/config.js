/* 站点设置。上线包把 window.__SITE__ 写进网页，本地预览时从 /api/config 读取。 */
export const SITE = Object.assign({ static: false, badge: '本地预览，未上线', wechatId: '', includeDemo: false, sharePages: false, operator: {}, nextUpdate: '', featured: [] }, window.__SITE__)
export const BRAND = '清和日本房产'
export const JPY_TO_RMB = 0.047
export const KIND = { 售: '买房', 租: '租房' }
