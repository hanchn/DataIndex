function renderGrid(el, items) {
  el.innerHTML = ''
  items.forEach(it => {
    const div = document.createElement('div')
    div.className = 'grid-item'
    div.innerHTML = `<div class="label">${it.label}</div><div class="value">${it.value}</div>`
    el.appendChild(div)
  })
}

function fetchSite() {
  chrome.runtime.sendMessage({ type: 'seller_sprite_get_site_stats' }, res => {
    const el = document.getElementById('site-stats')
    if (!res || !res.ok) renderGrid(el, [{ label: '错误', value: res && res.error ? res.error : '接口错误' }])
    else {
      const d = res.data
      renderGrid(el, [
        { label: '总商品数', value: d.totalProducts },
        { label: '今日订单', value: d.ordersToday },
        { label: '今日GMV', value: d.gmvToday },
        { label: '访客', value: d.visitorsToday }
      ])
    }
  })
}

function queryProduct() {
  const pid = document.getElementById('pid').value.trim()
  const el = document.getElementById('product-metrics')
  if (!pid) {
    renderGrid(el, [{ label: '提示', value: '请输入商品ID' }])
    return
  }
  chrome.runtime.sendMessage({ type: 'seller_sprite_get_metrics', productId: pid }, res => {
    if (!res || !res.ok) renderGrid(el, [{ label: '错误', value: res && res.error ? res.error : '接口错误' }])
    else {
      const d = res.data
      renderGrid(el, [
        { label: '价格', value: d.price },
        { label: '日销量', value: d.dailySales },
        { label: '月销量', value: d.monthlySales },
        { label: '评分', value: d.rating }
      ])
    }
  })
}

document.getElementById('query').addEventListener('click', queryProduct)
fetchSite()

function refreshAuthUI() {
  chrome.runtime.sendMessage({ type: 'seller_sprite_get_auth' }, res => {
    const userEl = document.getElementById('user')
    const loginBtn = document.getElementById('login')
    const logoutBtn = document.getElementById('logout')
    const a = res && res.ok ? res.data : null
    if (a && a.userName) {
      userEl.textContent = `· ${a.userName}`
      loginBtn.style.display = 'none'
      logoutBtn.style.display = 'inline-block'
    } else {
      userEl.textContent = ''
      loginBtn.style.display = 'inline-block'
      logoutBtn.style.display = 'none'
    }
  })
}

document.getElementById('login').addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'seller_sprite_login' }, () => refreshAuthUI())
})
document.getElementById('logout').addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'seller_sprite_logout' }, () => refreshAuthUI())
})

refreshAuthUI()