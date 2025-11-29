export function getConfig() {
  return new Promise(resolve => {
    chrome.storage.local.get('sellerSprite_config', v => resolve(v && v.sellerSprite_config ? v.sellerSprite_config : null))
  })
}

export function setConfig(cfg) {
  return new Promise(resolve => {
    chrome.storage.local.set({ sellerSprite_config: cfg }, () => resolve())
  })
}

async function loadMock() {
  const url = chrome.runtime.getURL('mock/data.json')
  const res = await fetch(url)
  return await res.json()
}

export async function fetchProductMetrics(productId) {
  const cfg = await getConfig()
  if (!cfg || cfg.useMock) {
    const mock = await loadMock()
    const item = mock.products.find(p => String(p.id) === String(productId))
    if (!item) throw new Error('Mock中未找到该商品')
    return item.metrics
  }
  const res = await fetch(`${cfg.baseUrl.replace(/\/$/, '')}/product/${encodeURIComponent(productId)}/metrics`)
  if (!res.ok) throw new Error('接口错误')
  return await res.json()
}

export async function fetchSiteStats() {
  const cfg = await getConfig()
  if (!cfg || cfg.useMock) {
    const mock = await loadMock()
    return mock.site
  }
  const res = await fetch(`${cfg.baseUrl.replace(/\/$/, '')}/site/stats`)
  if (!res.ok) throw new Error('接口错误')
  return await res.json()
}