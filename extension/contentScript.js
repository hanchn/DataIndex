let panel
let toggleBtn
let topbar

function detectProductId() {
  const el = document.querySelector('[data-product-id]')
  if (el) return el.getAttribute('data-product-id')
  const pidEl = document.querySelector('#product-id')
  if (pidEl) return pidEl.textContent?.trim()
  const m = location.pathname.match(/product\/(\w[\w-]+)/)
  if (m) return m[1]
  const qs = new URLSearchParams(location.search)
  if (qs.has('productId')) return qs.get('productId')
  return null
}

function createPanel() {
  if (panel) return panel
  panel = document.createElement('div')
  panel.id = 'seller-sprite-panel'
  panel.innerHTML = `
    <div class="ssp-header">
      <div class="ssp-title">CupsheIndex</div>
      <button class="ssp-close">×</button>
    </div>
    <div class="ssp-body">
      <div class="ssp-query">
        <input id="ssp-pid-input" placeholder="请输入商品ID，如 A1001" />
        <button id="ssp-pid-query">查询</button>
      </div>
      <div class="ssp-section">
        <div class="ssp-section-title">商品指标</div>
        <div class="ssp-metrics"></div>
      </div>
      <div class="ssp-section">
        <div class="ssp-section-title">关键词</div>
        <div class="ssp-keywords"></div>
      </div>
      <div class="ssp-section">
        <div class="ssp-section-title">竞品对比</div>
        <div class="ssp-competitors"></div>
      </div>
      <div class="ssp-section">
        <div class="ssp-section-title">来源</div>
        <div class="ssp-sources"></div>
      </div>
      <div class="ssp-section">
        <div class="ssp-section-title">人群画像</div>
        <div class="ssp-audience"></div>
      </div>
      <div class="ssp-section">
        <div class="ssp-section-title">销量趋势</div>
        <div class="ssp-sales"></div>
      </div>
      <div class="ssp-section">
        <div class="ssp-section-title">年度数据分析</div>
        <div class="ssp-annual"></div>
      </div>
      <div class="ssp-section">
        <div class="ssp-section-title">同比 / 环比</div>
        <div class="ssp-yoymom"></div>
      </div>
    </div>
  `
  document.body.appendChild(panel)
  const closeBtn = panel.querySelector('.ssp-close')
  closeBtn.addEventListener('click', () => panel.classList.remove('open'))
  const queryBtn = panel.querySelector('#ssp-pid-query')
  const input = panel.querySelector('#ssp-pid-input')
  if (input && !input.value) input.value = 'CUPSHE001'
  queryBtn.addEventListener('click', () => {
    const id = input.value.trim()
    if (!id) {
      renderError('请输入商品ID')
      return
    }
    chrome.runtime.sendMessage({ type: 'seller_sprite_get_metrics', productId: id }, res => {
      if (!res || !res.ok) renderError(res && res.error ? res.error : '接口错误')
      else renderMetrics(res.data)
    })
  })
  ;(async () => {
    const id = input && input.value ? input.value.trim() : 'CUPSHE001'
    const mock = await (async () => {
      try {
        const url = chrome.runtime.getURL('mock/data.json')
        const r = await fetch(url)
        const j = await r.json()
        const it = (j.products || []).find(p => String(p.id) === String(id))
        return it ? it.metrics : null
      } catch (_) {
        return null
      }
    })()
    if (mock) renderMetrics(mock)
  })()
  return panel
}

function ensureStyles() {
  if (document.getElementById('seller-sprite-styles')) return
  const style = document.createElement('style')
  style.id = 'seller-sprite-styles'
  style.textContent = `
    #seller-sprite-toggle { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; background: #1677ff; color: #fff; border: none; border-radius: 20px; padding: 10px 14px; font-size: 14px; cursor: grab; box-shadow: 0 6px 16px rgba(0,0,0,0.2); opacity: .5; transition: opacity .2s; }
    #seller-sprite-toggle:hover { opacity: 1; }
    #seller-sprite-toggle.dragging { cursor: grabbing; }
    #seller-sprite-panel { position: fixed; top: 0; right: 0; width: 360px; height: 100vh; background: #fff; box-shadow: -2px 0 12px rgba(0,0,0,0.15); z-index: 2147483646; transform: translateX(100%); transition: transform .25s ease; display: flex; flex-direction: column; }
    #seller-sprite-panel.open { transform: translateX(0); }
    #seller-sprite-panel .ssp-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border-bottom: 1px solid #f0f0f0; }
    #seller-sprite-panel .ssp-title { font-weight: 600; }
    #seller-sprite-panel .ssp-close { background: transparent; border: none; font-size: 18px; cursor: pointer; }
    #seller-sprite-panel .ssp-body { padding: 12px; overflow-y: auto; }
    #seller-sprite-panel .ssp-query { display: grid; grid-template-columns: 1fr auto; gap: 8px; margin-bottom: 12px; }
    #seller-sprite-panel .ssp-query input { border: 1px solid #d9d9d9; border-radius: 6px; padding: 6px 8px; font-size: 13px; }
    #seller-sprite-panel .ssp-query button { background: #1677ff; color: #fff; border: none; border-radius: 6px; padding: 6px 10px; cursor: pointer; }
    .ssp-section { margin-bottom: 16px; }
    .ssp-section-title { font-size: 13px; color: #555; margin-bottom: 8px; }
    .ssp-metrics { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .ssp-metric { background: #fafafa; border: 1px solid #eee; border-radius: 8px; padding: 8px; }
    .ssp-metric .label { font-size: 12px; color: #666; }
    .ssp-metric .value { font-size: 16px; font-weight: 600; }
    .ssp-keyword { display: inline-block; background: #f5faff; color: #1677ff; border: 1px solid #e6f4ff; padding: 4px 8px; margin: 4px; border-radius: 999px; font-size: 12px; }
    .ssp-competitor { border: 1px solid #eee; border-radius: 8px; padding: 8px; margin-bottom: 8px; }
    .ssp-competitor .name { font-weight: 600; }
    .ssp-sources { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .ssp-source { background: #fafafa; border: 1px solid #eee; border-radius: 8px; padding: 8px; }
    .ssp-audience { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .ssp-audience-item { background: #fafafa; border: 1px solid #eee; border-radius: 8px; padding: 8px; }
    .ssp-sales { display: grid; grid-template-columns: 1fr; gap: 8px; }
    .ssp-sales-item { background: #fafafa; border: 1px solid #eee; border-radius: 8px; padding: 8px; }
    .ssp-annual { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .ssp-annual-item { background: #fafafa; border: 1px solid #eee; border-radius: 8px; padding: 8px; }
    .ssp-yoymom { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .ssp-yoymom-item { background: #fafafa; border: 1px solid #eee; border-radius: 8px; padding: 8px; }
    #seller-sprite-topbar { position: fixed; top: 0; left: 0; right: 0; background: #fff; box-shadow: 0 2px 12px rgba(0,0,0,0.12); z-index: 2147483647; border-bottom: 1px solid #f0f0f0; }
    #seller-sprite-topbar .sstb-header { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; }
    #seller-sprite-topbar .sstb-title { font-weight: 600; }
    #seller-sprite-topbar .sstb-close { background: transparent; border: none; font-size: 16px; cursor: pointer; }
    #seller-sprite-topbar .sstb-body { padding: 8px 12px; }
    #seller-sprite-topbar .sstb-row { display: grid; grid-template-columns: repeat(6, minmax(120px, 1fr)); gap: 8px; }
    #seller-sprite-topbar .sstb-metric { background: #fafafa; border: 1px solid #eee; border-radius: 8px; padding: 8px; }
    #seller-sprite-topbar .sstb-metric .label { font-size: 12px; color: #666; }
    #seller-sprite-topbar .sstb-metric .value { font-size: 16px; font-weight: 600; }
    .chart-row { display: flex; align-items: center; gap: 8px; }
    .chart-label { font-size: 12px; color: #666; width: 80px; }
    .chart-bar { flex: 1; height: 8px; background: #f0f0f0; border-radius: 999px; overflow: hidden; }
    .chart-fill { height: 100%; background: #1677ff; border-radius: 999px; }
    .chart-value { width: 48px; text-align: right; font-size: 12px; color: #333; }
    .chart-gender { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .chart-progress { height: 10px; background: #f0f0f0; border-radius: 999px; overflow: hidden; }
    .chart-progress-fill { height: 100%; }
    .chart-progress-fill.female { background: #eb2f96; }
    .chart-progress-fill.male { background: #2f54eb; }
    .sparkline { width: 100%; height: 56px; display: block; }
    .chart-bars { display: grid; grid-template-columns: repeat(12, 1fr); gap: 4px; align-items: end; height: 80px; }
    .chart-bar-col { background: #e6f4ff; border-radius: 3px; }
    .kpi { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .kpi-item { background: #fafafa; border: 1px solid #eee; border-radius: 8px; padding: 8px; }
    .kpi-item .label { font-size: 12px; color: #666; }
    .kpi-item .value { font-size: 16px; font-weight: 600; }
    .yoymom { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .yoymom-item { background: #fafafa; border: 1px solid #eee; border-radius: 8px; padding: 8px; }
    .yoymom-item .pos { color: #52c41a; }
    .yoymom-item .neg { color: #f5222d; }
  `
  document.head.appendChild(style)
}

function ensureChartStyles() {
  if (document.getElementById('seller-sprite-chart-styles')) return
  const cs = document.createElement('style')
  cs.id = 'seller-sprite-chart-styles'
  cs.textContent = `
    .sparkline { width: 100%; height: 56px; display: block; }
    .chart-bars { display: grid; grid-template-columns: repeat(12, 1fr); gap: 4px; align-items: end; height: 80px; }
    .chart-bar-col { background: #e6f4ff; border-radius: 3px; }
    .sstb-charts { padding: 8px 12px; }
    .chart-title { font-size: 12px; color: #666; margin: 8px 0 4px; }
    .sstb-tabbar { display: flex; gap: 8px; padding: 8px 12px 0; }
    .sstb-tabbar button { background: #f5f5f5; border: 1px solid #d9d9d9; color: #333; border-radius: 6px; padding: 6px 10px; cursor: pointer; font-size: 12px; }
    .sstb-tabbar button.active { background: #1677ff; color: #fff; border-color: #1677ff; }
    .chart-content { padding: 8px 12px; }
  `
  document.head.appendChild(cs)
}

function ensureToggleBtn() {
  if (toggleBtn) return
  toggleBtn = document.createElement('button')
  toggleBtn.id = 'seller-sprite-toggle'
  toggleBtn.textContent = 'CupsheIndex'
  try {
    toggleBtn.style.setProperty('position', 'fixed', 'important')
    toggleBtn.style.setProperty('z-index', '2147483647', 'important')
    toggleBtn.style.setProperty('right', '16px', 'important')
    toggleBtn.style.setProperty('bottom', '16px', 'important')
    toggleBtn.style.setProperty('opacity', '.5', 'important')
  } catch (_) {}
  function setOpacity(v) {
    try { toggleBtn.style.setProperty('opacity', String(v), 'important') } catch (_) {}
  }
  toggleBtn.addEventListener('mouseenter', () => setOpacity(1))
  toggleBtn.addEventListener('mouseleave', () => setOpacity(0.5))
  toggleBtn.addEventListener('click', () => {
    if (toggleBtn.dataset.dragging === '1') return
    const pid = detectProductId()
    const p = createPanel()
    p.classList.add('open')
    const useId = pid || (document.getElementById('ssp-pid-input')?.value.trim() || 'CUPSHE001')
    chrome.runtime.sendMessage({ type: 'seller_sprite_get_metrics', productId: useId }, res => {
      if (!res || !res.ok) renderError(res && res.error ? res.error : '接口错误')
      else renderMetrics(res.data)
    })
  })
  ;(async () => {
    try {
      const pos = await new Promise(resolve => {
        chrome.storage.local.get('sellerSprite_ui', v => {
          const ui = v && v.sellerSprite_ui ? v.sellerSprite_ui : {}
          resolve(ui.togglePos || null)
        })
      })
      if (pos && typeof pos.x === 'number' && typeof pos.y === 'number') {
        toggleBtn.style.setProperty('left', `${pos.x}px`, 'important')
        toggleBtn.style.setProperty('top', `${pos.y}px`, 'important')
        toggleBtn.style.setProperty('right', 'auto', 'important')
        toggleBtn.style.setProperty('bottom', 'auto', 'important')
      }
    } catch (_) {}
  })()
  let dragStartX = 0, dragStartY = 0, dragOffsetX = 0, dragOffsetY = 0
  let moved = false
  let isDragging = false
  function onMove(e) {
    if (!isDragging) return
    if (e.cancelable) e.preventDefault()
    const cx = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX
    const cy = e.type.startsWith('touch') ? e.touches[0].clientY : e.clientY
    const x = cx - dragOffsetX
    const y = cy - dragOffsetY
    const w = toggleBtn.offsetWidth || 100
    const h = toggleBtn.offsetHeight || 40
    const maxX = (window.innerWidth || document.documentElement.clientWidth) - w - 8
    const maxY = (window.innerHeight || document.documentElement.clientHeight) - h - 8
    const nx = Math.max(8, Math.min(x, maxX))
    const ny = Math.max(8, Math.min(y, maxY))
    if (Math.abs(cx - dragStartX) > 3 || Math.abs(cy - dragStartY) > 3) moved = true
    toggleBtn.dataset.dragging = '1'
    toggleBtn.classList.add('dragging')
    toggleBtn.style.left = `${nx}px`
    toggleBtn.style.top = `${ny}px`
    toggleBtn.style.right = 'auto'
    toggleBtn.style.bottom = 'auto'
  }
  function onUp(e) {
    if (!isDragging) return
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
    document.removeEventListener('touchmove', onMove)
    document.removeEventListener('touchend', onUp)
    document.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerup', onUp)
    if (e.type === 'pointerup' && e.pointerId != null && toggleBtn.hasPointerCapture(e.pointerId)) toggleBtn.releasePointerCapture(e.pointerId)
    document.body.style.userSelect = ''
    const rect = toggleBtn.getBoundingClientRect()
    const pos = { x: Math.round(rect.left), y: Math.round(rect.top) }
    chrome.storage.local.get('sellerSprite_ui', v => {
      const ui = v && v.sellerSprite_ui ? v.sellerSprite_ui : {}
      ui.togglePos = pos
      chrome.storage.local.set({ sellerSprite_ui: ui }, () => {})
    })
    setTimeout(() => { toggleBtn.dataset.dragging = '0'; toggleBtn.classList.remove('dragging'); moved = false }, 0)
    isDragging = false
  }
  function onDown(e) {
    if (e.cancelable) e.preventDefault()
    dragStartX = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX
    dragStartY = e.type.startsWith('touch') ? e.touches[0].clientY : e.clientY
    const rect = toggleBtn.getBoundingClientRect()
    dragOffsetX = dragStartX - rect.left
    dragOffsetY = dragStartY - rect.top
    toggleBtn.dataset.dragging = '0'
    moved = false
    document.body.style.userSelect = 'none'
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
    document.addEventListener('touchmove', onMove, { passive: false })
    document.addEventListener('touchend', onUp)
    document.addEventListener('pointermove', onMove)
    document.addEventListener('pointerup', onUp)
    isDragging = true
  }
  function onPointerDown(e) {
    if (e.cancelable) e.preventDefault()
    if (e.pointerId != null) try { toggleBtn.setPointerCapture(e.pointerId) } catch (_) {}
    onDown(e)
  }
  toggleBtn.addEventListener('pointerdown', onPointerDown)
  toggleBtn.addEventListener('mousedown', onDown)
  toggleBtn.addEventListener('touchstart', onDown, { passive: false })
  document.body.appendChild(toggleBtn)
}

function renderError(msg) {
  const p = createPanel()
  p.classList.add('open')
  const metricsEl = p.querySelector('.ssp-metrics')
  const keywordsEl = p.querySelector('.ssp-keywords')
  const competitorsEl = p.querySelector('.ssp-competitors')
  metricsEl.innerHTML = `<div class="ssp-metric"><div class="label">错误</div><div class="value">${msg}</div></div>`
  keywordsEl.innerHTML = ''
  competitorsEl.innerHTML = ''
}

function renderMetrics(data) {
  const p = createPanel()
  const metricsEl = p.querySelector('.ssp-metrics')
  const keywordsEl = p.querySelector('.ssp-keywords')
  const competitorsEl = p.querySelector('.ssp-competitors')
  const sourcesEl = p.querySelector('.ssp-sources')
  const audienceEl = p.querySelector('.ssp-audience')
  const salesEl = p.querySelector('.ssp-sales')
  const annualEl = p.querySelector('.ssp-annual')
  const yoymomEl = p.querySelector('.ssp-yoymom')
  metricsEl.innerHTML = ''
  const items = [
    { label: '价格', value: data.price },
    { label: '日销量', value: data.dailySales },
    { label: '转化率', value: `${data.conversionRate}%` },
    { label: '月销量', value: data.monthlySales },
    { label: '库存', value: data.stock },
    { label: '评分', value: data.rating }
  ]
  items.forEach(it => {
    const div = document.createElement('div')
    div.className = 'ssp-metric'
    div.innerHTML = `<div class="label">${it.label}</div><div class="value">${it.value}</div>`
    metricsEl.appendChild(div)
  })
  keywordsEl.innerHTML = ''
  data.keywords.forEach(k => {
    const span = document.createElement('span')
    span.className = 'ssp-keyword'
    span.textContent = k
    keywordsEl.appendChild(span)
  })
  competitorsEl.innerHTML = ''
  data.competitors.forEach(c => {
    const div = document.createElement('div')
    div.className = 'ssp-competitor'
    div.innerHTML = `<div class="name">${c.name}</div><div>价格：${c.price}</div><div>销量：${c.sales}</div>`
    competitorsEl.appendChild(div)
  })
  sourcesEl.innerHTML = ''
  if (data.sources) {
    data.sources.forEach(s => {
      const row = document.createElement('div')
      row.className = 'chart-row'
      const label = document.createElement('div')
      label.className = 'chart-label'
      label.textContent = s.channel
      const bar = document.createElement('div')
      bar.className = 'chart-bar'
      const fill = document.createElement('div')
      fill.className = 'chart-fill'
      fill.style.width = `${s.share}%`
      bar.appendChild(fill)
      const val = document.createElement('div')
      val.className = 'chart-value'
      val.textContent = `${s.share}%`
      row.appendChild(label)
      row.appendChild(bar)
      row.appendChild(val)
      sourcesEl.appendChild(row)
    })
  }
  audienceEl.innerHTML = ''
  if (data.audience) {
    const gender = document.createElement('div')
    gender.className = 'chart-gender'
    const gf = document.createElement('div')
    gf.innerHTML = `<div class="chart-label">女</div><div class="chart-progress"><div class="chart-progress-fill female" style="width:${(data.audience.gender?.female || 0)}%"></div></div><div class="chart-value">${data.audience.gender?.female || 0}%</div>`
    const gm = document.createElement('div')
    gm.innerHTML = `<div class="chart-label">男</div><div class="chart-progress"><div class="chart-progress-fill male" style="width:${(data.audience.gender?.male || 0)}%"></div></div><div class="chart-value">${data.audience.gender?.male || 0}%</div>`
    gender.appendChild(gf)
    gender.appendChild(gm)
    audienceEl.appendChild(gender)
    (data.audience.age || []).forEach(a => {
      const row = document.createElement('div')
      row.className = 'chart-row'
      const label = document.createElement('div')
      label.className = 'chart-label'
      label.textContent = a.range
      const bar = document.createElement('div')
      bar.className = 'chart-bar'
      const fill = document.createElement('div')
      fill.className = 'chart-fill'
      fill.style.width = `${a.share}%`
      bar.appendChild(fill)
      const val = document.createElement('div')
      val.className = 'chart-value'
      val.textContent = `${a.share}%`
      row.appendChild(label)
      row.appendChild(bar)
      row.appendChild(val)
      audienceEl.appendChild(row)
    })
  }
  salesEl.innerHTML = ''
  if (data.salesTrend) {
    const spark = document.createElement('canvas')
    spark.className = 'sparkline'
    spark.width = 320
    spark.height = 56
    salesEl.appendChild(spark)
    const ctx = spark.getContext('2d')
    const pts = (data.salesTrend.last7Days || []).map(x => x.sales)
    const n = pts.length
    const max = Math.max.apply(null, pts.concat([1]))
    const min = Math.min.apply(null, pts.concat([0]))
    const w = spark.width
    const h = spark.height
    ctx.clearRect(0,0,w,h)
    ctx.strokeStyle = '#1677ff'
    ctx.lineWidth = 2
    for (let i = 0; i < n; i++) {
      const x = i === 0 ? 0 : Math.round(i * (w - 2) / (n - 1))
      const y = h - Math.round((pts[i] - min) / (max - min || 1) * (h - 4)) - 2
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
    const barsWrap = document.createElement('div')
    barsWrap.className = 'chart-bars'
    const months = data.salesTrend.last12Months || []
    const mmax = Math.max.apply(null, months.map(x => x.sales).concat([1]))
    months.forEach(m => {
      const col = document.createElement('div')
      col.className = 'chart-bar-col'
      col.style.height = `${Math.round(m.sales / mmax * 100)}%`
      col.title = `${m.month} ${m.sales}`
      barsWrap.appendChild(col)
    })
    salesEl.appendChild(barsWrap)
  }
  annualEl.innerHTML = ''
  if (data.annual) {
    const wrap = document.createElement('div')
    wrap.className = 'kpi'
    const k1 = document.createElement('div')
    k1.className = 'kpi-item'
    k1.innerHTML = `<div class="label">年度(${data.annual.year})销量</div><div class="value">${data.annual.totalSales}</div>`
    const k2 = document.createElement('div')
    k2.className = 'kpi-item'
    k2.innerHTML = `<div class="label">年度(${data.annual.year})收入</div><div class="value">${data.annual.revenue}</div>`
    wrap.appendChild(k1)
    wrap.appendChild(k2)
    annualEl.appendChild(wrap)
  }
  yoymomEl.innerHTML = ''
  const yoy = data.yoy || {}
  const mom = data.mom || {}
  if (yoy.sales !== undefined || yoy.revenue !== undefined) {
    const ydiv = document.createElement('div')
    ydiv.className = 'yoymom-item'
    const ys = yoy.sales ?? 0
    const yr = yoy.revenue ?? 0
    const ysClass = ys >= 0 ? 'pos' : 'neg'
    const yrClass = yr >= 0 ? 'pos' : 'neg'
    ydiv.innerHTML = `<div class="label">同比</div><div class="value"><span class="${ysClass}">${ys}%</span> · <span class="${yrClass}">${yr}%</span></div>`
    yoymomEl.appendChild(ydiv)
  }
  if (mom.sales !== undefined || mom.revenue !== undefined) {
    const mdiv = document.createElement('div')
    mdiv.className = 'yoymom-item'
    const ms = mom.sales ?? 0
    const mr = mom.revenue ?? 0
    const msClass = ms >= 0 ? 'pos' : 'neg'
    const mrClass = mr >= 0 ? 'pos' : 'neg'
    mdiv.innerHTML = `<div class="label">环比</div><div class="value"><span class="${msClass}">${ms}%</span> · <span class="${mrClass}">${mr}%</span></div>`
    yoymomEl.appendChild(mdiv)
  }
}

chrome.runtime.onMessage.addListener(msg => {
  if (msg && msg.type === 'seller_sprite_toggle_panel') {
    const p = createPanel()
    p.classList.toggle('open')
  }
  if (msg && msg.type === 'seller_sprite_show_top_metrics') {
    renderTopLoading()
    const pid = detectProductId() || 'CUPSHE001'
    chrome.runtime.sendMessage({ type: 'seller_sprite_get_metrics', productId: pid }, res => {
      if (!res || !res.ok) renderTopError(res && res.error ? res.error : '接口错误')
      else renderTopMetrics(res.data)
    })
  }
})

ensureStyles()
ensureChartStyles()
ensureToggleBtn()

function ensureTopBar() {
  if (topbar) return topbar
  topbar = document.createElement('div')
  topbar.id = 'seller-sprite-topbar'
  topbar.innerHTML = `
    <div class="sstb-header">
      <div class="sstb-title">CupsheIndex · 当前商品数据</div>
      <button class="sstb-close">关闭</button>
    </div>
    <div class="sstb-body">
      <div class="sstb-row"></div>
    </div>
  `
  document.body.appendChild(topbar)
  const closeBtn = topbar.querySelector('.sstb-close')
  closeBtn.addEventListener('click', () => topbar.remove())
  return topbar
}

function renderTopError(msg) {
  const tb = ensureTopBar()
  const row = tb.querySelector('.sstb-row')
  row.innerHTML = ''
  const div = document.createElement('div')
  div.className = 'sstb-metric'
  div.innerHTML = `<div class="label">错误</div><div class="value">${msg}</div>`
  row.appendChild(div)
}

function renderTopMetrics(d) {
  const tb = ensureTopBar()
  const row = tb.querySelector('.sstb-row')
  const body = tb.querySelector('.sstb-body')
  row.innerHTML = ''
  const items = [
    { label: '价格', value: d.price },
    { label: '日销量', value: d.dailySales },
    { label: '转化率', value: `${d.conversionRate}%` },
    { label: '月销量', value: d.monthlySales },
    { label: '库存', value: d.stock },
    { label: '评分', value: d.rating }
  ]
  items.forEach(it => {
    const div = document.createElement('div')
    div.className = 'sstb-metric'
    div.innerHTML = `<div class="label">${it.label}</div><div class="value">${it.value}</div>`
    row.appendChild(div)
  })
  const oldCharts = tb.querySelector('.sstb-charts')
  if (oldCharts) oldCharts.remove()
  const oldTabs = tb.querySelector('.sstb-tabbar')
  if (oldTabs) oldTabs.remove()
  const tabbar = document.createElement('div')
  tabbar.className = 'sstb-tabbar'
  const tabs = [
    { key: 'trend', text: '趋势' },
    { key: 'sources', text: '来源' },
    { key: 'audience', text: '人群' },
    { key: 'yoymom', text: '同比/环比' }
  ]
  const content = document.createElement('div')
  content.className = 'chart-content'
  function renderTab(k) {
    content.innerHTML = ''
    if (k === 'trend') {
      const t1 = document.createElement('div')
      t1.className = 'chart-title'
      t1.textContent = '近7天销量折线图'
      content.appendChild(t1)
      const spark = document.createElement('canvas')
      spark.className = 'sparkline'
      spark.width = Math.min(600, document.documentElement.clientWidth - 40)
      spark.height = 56
      content.appendChild(spark)
      const ctx = spark.getContext('2d')
      const pts = (d.salesTrend && d.salesTrend.last7Days ? d.salesTrend.last7Days.map(x => x.sales) : [])
      if (pts.length > 0) {
        const n = pts.length
        const max = Math.max.apply(null, pts.concat([1]))
        const min = Math.min.apply(null, pts.concat([0]))
        const w = spark.width
        const h = spark.height
        ctx.clearRect(0,0,w,h)
        ctx.strokeStyle = '#1677ff'
        ctx.lineWidth = 2
        for (let i = 0; i < n; i++) {
          const x = i === 0 ? 0 : Math.round(i * (w - 2) / (n - 1))
          const y = h - Math.round((pts[i] - min) / (max - min || 1) * (h - 4)) - 2
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      const t2 = document.createElement('div')
      t2.className = 'chart-title'
      t2.textContent = '近12个月销量柱状图'
      content.appendChild(t2)
      const months = d.salesTrend && d.salesTrend.last12Months ? d.salesTrend.last12Months : []
      if (months.length > 0) {
        const mwrap = document.createElement('div')
        mwrap.className = 'chart-bars'
        const mmax = Math.max.apply(null, months.map(x => x.sales).concat([1]))
        months.forEach(m => {
          const col = document.createElement('div')
          col.className = 'chart-bar-col'
          col.style.height = `${Math.round(m.sales / mmax * 100)}%`
          col.title = `${m.month} ${m.sales}`
          mwrap.appendChild(col)
        })
        content.appendChild(mwrap)
      }
    }
    if (k === 'sources') {
      const list = d.sources || []
      list.forEach(s => {
        const row = document.createElement('div')
        row.className = 'chart-row'
        const label = document.createElement('div')
        label.className = 'chart-label'
        label.textContent = s.channel
        const bar = document.createElement('div')
        bar.className = 'chart-bar'
        const fill = document.createElement('div')
        fill.className = 'chart-fill'
        fill.style.width = `${s.share}%`
        bar.appendChild(fill)
        const val = document.createElement('div')
        val.className = 'chart-value'
        val.textContent = `${s.share}%`
        row.appendChild(label)
        row.appendChild(bar)
        row.appendChild(val)
        content.appendChild(row)
      })
    }
    if (k === 'audience') {
      const gender = document.createElement('div')
      gender.className = 'chart-gender'
      const gf = document.createElement('div')
      gf.innerHTML = `<div class="chart-label">女</div><div class="chart-progress"><div class="chart-progress-fill female" style="width:${(d.audience?.gender?.female || 0)}%"></div></div><div class="chart-value">${d.audience?.gender?.female || 0}%</div>`
      const gm = document.createElement('div')
      gm.innerHTML = `<div class="chart-label">男</div><div class="chart-progress"><div class="chart-progress-fill male" style="width:${(d.audience?.gender?.male || 0)}%"></div></div><div class="chart-value">${d.audience?.gender?.male || 0}%</div>`
      gender.appendChild(gf)
      gender.appendChild(gm)
      content.appendChild(gender)
      (d.audience?.age || []).forEach(a => {
        const row = document.createElement('div')
        row.className = 'chart-row'
        const label = document.createElement('div')
        label.className = 'chart-label'
        label.textContent = a.range
        const bar = document.createElement('div')
        bar.className = 'chart-bar'
        const fill = document.createElement('div')
        fill.className = 'chart-fill'
        fill.style.width = `${a.share}%`
        bar.appendChild(fill)
        const val = document.createElement('div')
        val.className = 'chart-value'
        val.textContent = `${a.share}%`
        row.appendChild(label)
        row.appendChild(bar)
        row.appendChild(val)
        content.appendChild(row)
      })
    }
    if (k === 'yoymom') {
      const yoy = d.yoy || {}
      const mom = d.mom || {}
      const wrap = document.createElement('div')
      wrap.className = 'yoymom'
      const ydiv = document.createElement('div')
      ydiv.className = 'yoymom-item'
      const ys = yoy.sales ?? 0
      const yr = yoy.revenue ?? 0
      const ysClass = ys >= 0 ? 'pos' : 'neg'
      const yrClass = yr >= 0 ? 'pos' : 'neg'
      ydiv.innerHTML = `<div class="label">同比</div><div class="value"><span class="${ysClass}">${ys}%</span> · <span class="${yrClass}">${yr}%</span></div>`
      const mdiv = document.createElement('div')
      mdiv.className = 'yoymom-item'
      const ms = mom.sales ?? 0
      const mr = mom.revenue ?? 0
      const msClass = ms >= 0 ? 'pos' : 'neg'
      const mrClass = mr >= 0 ? 'pos' : 'neg'
      mdiv.innerHTML = `<div class="label">环比</div><div class="value"><span class="${msClass}">${ms}%</span> · <span class="${mrClass}">${mr}%</span></div>`
      wrap.appendChild(ydiv)
      wrap.appendChild(mdiv)
      content.appendChild(wrap)
    }
  }
  tabs.forEach(t => {
    const b = document.createElement('button')
    b.textContent = t.text
    b.addEventListener('click', () => {
      Array.from(tabbar.querySelectorAll('button')).forEach(x => x.classList.remove('active'))
      b.classList.add('active')
      renderTab(t.key)
    })
    tabbar.appendChild(b)
  })
  body.appendChild(tabbar)
  body.appendChild(content)
  const first = tabbar.querySelector('button')
  if (first) {
    first.classList.add('active')
    renderTab('trend')
  }
}

function renderTopLoading() {
  const tb = ensureTopBar()
  const row = tb.querySelector('.sstb-row')
  row.innerHTML = ''
  const div = document.createElement('div')
  div.className = 'sstb-metric'
  div.innerHTML = `<div class="label">加载中</div><div class="value">请稍候...</div>`
  row.appendChild(div)
}