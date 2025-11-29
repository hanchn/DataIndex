function load() {
  chrome.runtime.sendMessage({ type: 'seller_sprite_get_site_stats' }, () => {})
  chrome.storage.local.get('sellerSprite_config', v => {
    const cfg = v && v.sellerSprite_config ? v.sellerSprite_config : { useMock: true, baseUrl: '', auth: { useMockAuth: true, clientId: '', authorizeUrl: '', tokenExchangeUrl: '' } }
    document.getElementById('useMock').checked = !!cfg.useMock
    document.getElementById('baseUrl').value = cfg.baseUrl || ''
    const acfg = cfg.auth || {}
    document.getElementById('useMockAuth').checked = !!acfg.useMockAuth
    document.getElementById('clientId').value = acfg.clientId || ''
    document.getElementById('authorizeUrl').value = acfg.authorizeUrl || ''
    document.getElementById('tokenExchangeUrl').value = acfg.tokenExchangeUrl || ''
  })
}

function save() {
  const useMock = document.getElementById('useMock').checked
  const baseUrl = document.getElementById('baseUrl').value.trim()
  const useMockAuth = document.getElementById('useMockAuth').checked
  const clientId = document.getElementById('clientId').value.trim()
  const authorizeUrl = document.getElementById('authorizeUrl').value.trim()
  const tokenExchangeUrl = document.getElementById('tokenExchangeUrl').value.trim()
  chrome.runtime.sendMessage({ type: 'seller_sprite_set_config', config: { useMock, baseUrl, auth: { useMockAuth, clientId, authorizeUrl, tokenExchangeUrl } } }, res => {
    const s = document.getElementById('status')
    if (res && res.ok) s.textContent = '已保存'
    else s.textContent = '保存失败'
    setTimeout(() => s.textContent = '', 1500)
  })
}

document.getElementById('save').addEventListener('click', save)
load()