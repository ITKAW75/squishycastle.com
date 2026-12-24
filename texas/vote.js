(() => {
  'use strict'
  const $ = s => document.querySelector(s)
  const dialog = $('#ballot'), approve = $('#confirm'), cancel = $('#cancel')
  const see = $('#see'), section = $('#result'), totals = $('#totals')
  const cards = [...document.querySelectorAll('[data-choice]')]
  const ids = cards.map(b => b.dataset.choice)
  const key = 'squishy-castle-texas-pick-v1'
  let choice, submitted = previous(), busy = false, reading = false, generation = 0
  function previous() {
    try {
      const pick = localStorage.getItem(key)
      return ids.includes(pick) ? pick : null
    } catch { return null }
  }
  const title = b => b.querySelector('strong').textContent
  const type = b => b.querySelector('.label span').textContent
  function showPick() {
    for (const b of cards) {
      const picked = b.dataset.choice === submitted
      b.classList.toggle('chosen', picked)
      b.querySelector('use').setAttribute('href',picked ? '#i-check' : '#i-heart')
      b.setAttribute('aria-label',title(b) + ', ' + type(b) + (picked ? ', your pick' : '') + (submitted ? '. View design' : '. View and vote'))
    }
  }
  function preview(b) {
    if (busy || dialog.open) return
    submitted = submitted || previous()
    choice = b.dataset.choice
    $('#pick').textContent = title(b) + ' • ' + type(b)
    $('#bio').textContent = b.closest('article').querySelector('.story').textContent
    $('#portrait').src = b.querySelector('img').src
    $('#portrait').alt = b.querySelector('img').alt
    $('#issue').textContent = ''
    approve.hidden = !!submitted
    $('#confirm span').textContent = 'Vote for ' + title(b)
    cancel.textContent = submitted ? 'Close' : 'Go back'
    dialog.showModal()
    dialog.scrollTop = 0
  }
  async function call(slug) {
    const control = new AbortController()
    const timer = setTimeout(() => control.abort(),12000)
    try {
      const r = await fetch('https://wgkhaaqfmxrmdfllslth.supabase.co/rest/v1/rpc/castle_texas_poll', {
        method:'POST', headers:{apikey:'sb_publishable_dW0NVqV67w4m8GtcUTUe7Q_eZkD1OYZ','Content-Type':'application/json'},
        credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',
        body:JSON.stringify({p_choice:slug}),signal:control.signal
      })
      if (!r.ok) throw new Error(r.status === 429 ? 'wait' : 'unavailable')
      const data = await r.json()
      if (!ids.every(id => Number.isSafeInteger(data?.totals?.[id]) && data.totals[id] >= 0)
          || ids.reduce((n,id) => n + data.totals[id],0) !== data.total) throw new Error('count')
      return data
    } finally { clearTimeout(timer) }
  }
  function paint(data, focus) {
    const n = data.total
    const friend = cards.find(b => b.dataset.choice === submitted)
    $('#response').textContent = friend ? 'Your pick is ' + title(friend) + '!' : 'Community votes'
    $('#sum').textContent = n === 0 ? 'No votes yet. Who will be first?' : n.toLocaleString('en-US') + (n === 1 ? ' vote' : ' votes') + ' so far'
    totals.replaceChildren()
    for (const b of cards) {
      const count = data.totals[b.dataset.choice]
      const line = document.createElement('li')
      const label = document.createElement('span')
      const progress = document.createElement('progress')
      const number = document.createElement('b')
      if (b === friend) line.className = 'mine'
      label.textContent = title(b)
      progress.max = n || 1
      progress.value = count
      progress.setAttribute('aria-hidden','true')
      number.textContent = count.toLocaleString('en-US')
      line.append(label, progress, number)
      totals.append(line)
    }
    $('#message').textContent = ''
    section.hidden = false
    see.setAttribute('aria-expanded','true')
    see.hidden = true
    if (focus) {
      section.focus({preventScroll:true})
      section.scrollIntoView({block:'center'})
    }
  }
  async function read(focus) {
    if (busy || reading) return
    const token = ++generation
    reading = true
    see.disabled = $('#refresh').disabled = true
    $('#message').textContent = 'Checking the votes…'
    try {
      const data = await call(null)
      if (token === generation) paint(data, focus && !dialog.open)
    } catch {
      if (token === generation) $('#message').textContent = 'Couldn’t load the votes. Please check your connection and try again.'
    } finally {
      reading = false
      see.disabled = $('#refresh').disabled = false
    }
  }
  async function vote() {
    if (busy || !dialog.open || !ids.includes(choice)) return
    submitted = submitted || previous()
    if (submitted) {
      dialog.close()
      showPick()
      await read(true)
      return
    }
    busy = true
    generation++
    $('#message').textContent = ''
    approve.disabled = cancel.disabled = true
    $('#issue').textContent = ''
    dialog.setAttribute('aria-busy','true')
    const pick = choice
    try {
      const data = await call(pick)
      submitted = pick
      try { localStorage.setItem(key,pick) } catch {}
      showPick()
      dialog.close()
      paint(data,true)
    } catch (e) {
      $('#issue').textContent = e.message === 'wait' ? 'Lots of votes right now. Please try again in a minute.' : 'We couldn’t confirm your vote. Check your connection and try again.'
    } finally {
      busy = false
      approve.disabled = cancel.disabled = false
      dialog.removeAttribute('aria-busy')
    }
  }
  dialog.addEventListener('cancel',e => { if (busy) e.preventDefault() })
  dialog.addEventListener('click',e => {
    if (busy || e.target !== dialog) return
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
  })
  cancel.onclick = () => { if (!busy) dialog.close() }
  approve.onclick = () => {
    if (navigator.locks?.request) navigator.locks.request(key,vote).catch(() => { $('#issue').textContent = 'Couldn’t start voting. Please reopen this page.' })
    else vote()
  }
  see.hidden = false
  see.onclick = () => read(true)
  $('#refresh').onclick = () => read(false)
  for (const b of cards) {
    b.onclick = () => preview(b)
    b.disabled = false
  }
  function sync() {
    if (busy || submitted || !previous()) return
    submitted = previous()
    if (dialog.open) dialog.close()
    showPick()
    read(false)
  }
  window.addEventListener('storage',sync)
  window.addEventListener('pageshow',sync)
  if (submitted) {
    showPick()
    read(false)
  }
})()
