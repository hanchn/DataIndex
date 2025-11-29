import { getConfig, setConfig, fetchProductMetrics, fetchSiteStats } from './utils/api.js'
import { getAuth, setAuth, clearAuth, isAuthValid, startFeishuOAuth } from './utils/auth.js'

chrome.runtime.onInstalled.addListener(() => {
  getConfig().then(cfg => {
    if (!cfg) setConfig({ useMock: true, baseUrl: '', auth: { useMockAuth: true, clientId: '', authorizeUrl: '', tokenExchangeUrl: '' } })
  })
  chrome.contextMenus.create({ id: 'seller_sprite_open_panel', title: '打开 CupsheIndex 面板', contexts: ['page'] })
  chrome.contextMenus.create({ id: 'seller_sprite_show_top_metrics', title: '识别当前商品', contexts: ['page'] })
  chrome.action.setBadgeText({ text: 'CI' })
  chrome.action.setBadgeBackgroundColor({ color: '#1677ff' })
  setActionIcons()
})

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'seller_sprite_open_panel' && tab && tab.id) {
    chrome.tabs.sendMessage(tab.id, { type: 'seller_sprite_toggle_panel' })
  }
  if (info.menuItemId === 'seller_sprite_show_top_metrics' && tab && tab.id) {
    chrome.tabs.sendMessage(tab.id, { type: 'seller_sprite_show_top_metrics' })
  }
})

chrome.runtime.onStartup?.addListener(() => {
  setActionIcons()
})

function setActionIcons() {
  try {
    const sizes = [16, 32, 48]
    const imgs = {}
    sizes.forEach(sz => {
      const oc = new OffscreenCanvas(sz, sz)
      const ctx = oc.getContext('2d')
      ctx.clearRect(0, 0, sz, sz)
      ctx.fillStyle = '#1677ff'
      ctx.beginPath()
      ctx.arc(sz / 2, sz / 2, sz / 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.font = `${Math.floor(sz * 0.5)}px sans-serif`
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('CI', sz / 2, sz / 2)
      imgs[sz] = ctx.getImageData(0, 0, sz, sz)
    })
    chrome.action.setIcon({ imageData: imgs })
  } catch (e) {
    // ignore
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'seller_sprite_get_metrics') {
    (async () => {
      let a = await getAuth()
      if (!isAuthValid(a)) {
        const cfg = await getConfig()
        const useMockAuth = !!(cfg && cfg.auth && cfg.auth.useMockAuth)
        if (useMockAuth) {
          a = await startFeishuOAuth()
        } else {
          throw new Error('未登录或登录已过期')
        }
      }
      const data = await fetchProductMetrics(message.productId)
      sendResponse({ ok: true, data })
    })().catch(err => sendResponse({ ok: false, error: String(err) }))
    return true
  }
  if (message.type === 'seller_sprite_get_site_stats') {
    (async () => {
      let a = await getAuth()
      if (!isAuthValid(a)) {
        const cfg = await getConfig()
        const useMockAuth = !!(cfg && cfg.auth && cfg.auth.useMockAuth)
        if (useMockAuth) {
          a = await startFeishuOAuth()
        } else {
          throw new Error('未登录或登录已过期')
        }
      }
      const data = await fetchSiteStats()
      sendResponse({ ok: true, data })
    })().catch(err => sendResponse({ ok: false, error: String(err) }))
    return true
  }
  if (message.type === 'seller_sprite_set_config') {
    setConfig(message.config).then(() => sendResponse({ ok: true })).catch(err => sendResponse({ ok: false, error: String(err) }))
    return true
  }
  if (message.type === 'seller_sprite_get_auth') {
    getAuth().then(a => sendResponse({ ok: true, data: a })).catch(err => sendResponse({ ok: false, error: String(err) }))
    return true
  }
  if (message.type === 'seller_sprite_login') {
    startFeishuOAuth().then(a => sendResponse({ ok: true, data: a })).catch(err => sendResponse({ ok: false, error: String(err) }))
    return true
  }
  if (message.type === 'seller_sprite_logout') {
    clearAuth().then(() => sendResponse({ ok: true })).catch(err => sendResponse({ ok: false, error: String(err) }))
    return true
  }
})