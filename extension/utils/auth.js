function now() {
  return Math.floor(Date.now() / 1000)
}

export function getAuth() {
  return new Promise(resolve => {
    chrome.storage.local.get('sellerSprite_auth', v => resolve(v && v.sellerSprite_auth ? v.sellerSprite_auth : null))
  })
}

export function setAuth(auth) {
  return new Promise(resolve => {
    chrome.storage.local.set({ sellerSprite_auth: auth }, () => resolve())
  })
}

export function clearAuth() {
  return new Promise(resolve => {
    chrome.storage.local.remove('sellerSprite_auth', () => resolve())
  })
}

export function isAuthValid(auth) {
  if (!auth) return false
  if (!auth.accessToken) return false
  if (!auth.expiresAt) return false
  return auth.expiresAt > now() + 60
}

export async function startFeishuOAuth() {
  const cfg = await new Promise(resolve => chrome.storage.local.get('sellerSprite_config', v => resolve(v && v.sellerSprite_config ? v.sellerSprite_config : { useMock: true })))
  const acfg = (cfg && cfg.auth) ? cfg.auth : { useMockAuth: true }
  if (acfg.useMockAuth) {
    const auth = { accessToken: 'mock-token', userName: 'Mock用户', expiresAt: now() + 30 * 24 * 3600 }
    await setAuth(auth)
    return auth
  }
  const redirect = chrome.identity.getRedirectURL()
  const state = Math.random().toString(36).slice(2)
  const authUrlBase = acfg.authorizeUrl || 'https://open.feishu.cn/open-apis/authen/v1/index'
  const url = `${authUrlBase}?app_id=${encodeURIComponent(acfg.clientId)}&redirect_uri=${encodeURIComponent(redirect)}&state=${encodeURIComponent(state)}`
  const responseUrl = await new Promise((resolve, reject) => {
    chrome.identity.launchWebAuthFlow({ url, interactive: true }, u => {
      if (chrome.runtime.lastError) reject(chrome.runtime.lastError)
      else if (!u) reject(new Error('未返回授权结果'))
      else resolve(u)
    })
  })
  const parsed = new URL(responseUrl)
  const code = parsed.searchParams.get('code')
  if (!code) throw new Error('未获取到授权码')
  if (!acfg.tokenExchangeUrl) throw new Error('未配置令牌交换地址')
  const res = await fetch(acfg.tokenExchangeUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, redirect_uri: redirect }) })
  if (!res.ok) throw new Error('令牌交换失败')
  const data = await res.json()
  const auth = { accessToken: data.access_token, userName: data.user_name || '', expiresAt: now() + (data.expires_in || 3600) }
  await setAuth(auth)
  return auth
}