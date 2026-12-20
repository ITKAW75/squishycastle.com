(() => {
  const $ = selector => document.querySelector(selector)
  const dialog = $('#viewer')
  const video = $('video')
  const image = $('.big-shot')
  const direct = $('.direct')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const canPreview = typeof dialog.showModal === 'function'

  // A separate, muted-by-default menu theme. Never share state with game SFX.
  const music = $('#home-theme')
  const note = $('#music-toggle')
  let enabled = false, away = false, watching = false, nearEnd = false, revision = 0
  const available = () => !away && !watching && !document.hidden
  function musicState(on) {
    enabled = on
    music.muted = !enabled
    note.setAttribute('aria-pressed', String(enabled))
    note.title = enabled ? 'Mute music' : 'Play music'
  }
  function syncMusic() {
    const id = ++revision
    if (!available()) {
      nearEnd = false
      music.pause()
      return
    }
    // Some devices defer even silent playback until the first tap.
    music.play().catch(() => {
      if (id === revision && available()) musicState(false)
    })
  }
  note.addEventListener('click', () => {
    musicState(!enabled)
    if (enabled) syncMusic()
  })
  music.addEventListener('timeupdate', () => {
    if (music.currentTime > music.duration - 1) nearEnd = true
    else if (music.currentTime > 1) nearEnd = false
  })
  function resumeLoop() {
    if (available() && music.paused && (music.ended || (nearEnd && music.currentTime === 0))) {
      nearEnd = false
      syncMusic()
    }
  }
  music.addEventListener('pause', resumeLoop)
  music.addEventListener('ended', resumeLoop)
  window.addEventListener('pagehide', () => { away = true; syncMusic() })
  window.addEventListener('pageshow', () => { away = false; syncMusic() })
  document.addEventListener('visibilitychange', syncMusic)
  musicState(false)
  note.hidden = false

  // Keep normal links for downloads, new tabs and browsers without modal support.
  for (const link of document.querySelectorAll('[data-watch],[data-shot]')) {
    link.addEventListener('click', event => {
      if (!canPreview || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      const film = link.hasAttribute('data-watch')
      const title = film ? 'Squishy Castle trailer' : link.closest('article').querySelector('h3').textContent
      dialog.setAttribute('aria-label', title)
      $('.media-head h2').textContent = title
      video.hidden = !film
      image.hidden = film
      direct.href = link.href
      direct.textContent = film ? 'Open video' : 'Open image'
      if (!film) {
        image.src = link.href
        image.alt = link.querySelector('img').alt
      }
      dialog.showModal()
      if (film) {
        watching = true
        syncMusic()
        if (!video.hasAttribute('src')) video.src = link.href
        // Mobile browsers may require a second tap on the native controls.
        video.play().catch(() => {})
      }
    })
  }
  $('.close').onclick = () => dialog.close()
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
  })
  dialog.addEventListener('close', () => {
    if (!video.hasAttribute('src')) return
    video.pause()
    video.removeAttribute('src')
    video.load()
    watching = false
    syncMusic()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause()
  })

  function updatePlayLinks() {
    try {
      const save = JSON.parse(localStorage.getItem('squishy-castle-garden-v1'))
      if (save?.wave > 0 || save?.board?.some(id => Number.isInteger(id) && id >= 0)) {
        for (const label of document.querySelectorAll('.play span')) label.textContent = save.cleared === 28 ? 'Play again' : 'Continue'
      }
    } catch { /* The game also works without persistent storage. */ }
  }
  window.addEventListener('pageshow', updatePlayLinks)

  const copyGuide = $('#copy-guide')
  const copyResult = $('#copy-result')
  copyGuide?.removeAttribute('hidden')
  copyGuide?.addEventListener('click', async () => {
    const gameUrl = $('.game-address').href
    try {
      await navigator.clipboard.writeText(gameUrl)
      copyResult.textContent = 'Link copied. Paste it into Safari.'
    } catch {
      // Some in-app browsers block the clipboard. Keep a selectable address.
      copyResult.textContent = gameUrl
      const selection = window.getSelection()
      selection?.selectAllChildren(copyResult)
    }
  })

  // Each sheet contains four rows of four character portraits in game order.
  const names = ['Rosie','Frost','Ember','Goldie','Glimmer','Sprout','Bubbles','Zippy',
    'Luna','Berry','Sunny','Prism','Pearl','Minty','Twinkle','Puff',
    'Petal','Buzz','Cocoa','Swirl','Splash','Coral','Melon','Scoop',
    'Pip','Peach','Gem','Sterling','Axie','Tide','Hopper','Wish']
  const pairs = [
    [1,2,'Frostfire','Slow down a whole group of visitors.'],
    [0,4,'Glitter Hearts','Bounce hearts from one visitor to the next.'],
    [3,5,'Golden Bloom','Send sparks flying even faster.'],
    [6,7,'Bubble Zap','Stop a group in a burst of bubbles.'],
    [8,10,'Eclipse','Make every hit bigger and brighter.'],
    [9,13,'Berry Burst','Send three sparks at once.'],
    [12,15,'Pearl Clouds','Push visitors back down the path.'],
    [11,14,'Star Shower','Splash the path with rainbow light.'],
    [16,17,'Honey Garden','Slow the crowd with sticky flowers.'],
    [18,19,'Cookie Dough','Bounce a spark to two more visitors.'],
    [20,21,'Tidal Wave','Wash a group back down the path.'],
    [22,23,'Melon Ice','Freeze three visitors at once.'],
    [24,25,'Peach Paws','Send sparks twice as fast.'],
    [26,27,'Mirror Magic','Shine beams across the lawn.'],
    [28,29,'Ocean Hugs','Send out a wave of sleepy bubbles.'],
    [30,31,'Wishing Pond','Make rainbow bursts jump twice.']
  ]
  const stage = $('.pair-stage')
  const duo = $('.duo')
  let current = 0
  function changePair(step) {
    current = (current + step + pairs.length) % pairs.length
    const [a,b,power,effect] = pairs[current]
    duo.querySelectorAll('.friend').forEach((friend,i) => {
      const id = i ? b : a
      const toy = friend.querySelector('.toy')
      toy.classList.toggle('later', id >= 16)
      toy.style.setProperty('--x', (id % 4)*100/3+'%')
      toy.style.setProperty('--y', Math.floor(id % 16 / 4)*100/3+'%')
      friend.querySelector('span').textContent = names[id]
    })
    $('.power .sr').textContent = names[a]+' and '+names[b]
    $('.power h3').textContent = power
    $('.power p').textContent = effect
    $('.pager').textContent = (current+1)+' / '+pairs.length
    if (!reduced.matches && duo.animate) {
      duo.animate([{opacity:.4,transform:'translateX('+step*20+'px) scale(.96)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'})
    }
  }
  $('.back').onclick = () => changePair(-1)
  $('.next').onclick = () => changePair(1)
  stage.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      changePair(e.key === 'ArrowLeft' ? -1 : 1)
    }
  })
  let start
  duo.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return
    duo.setPointerCapture(e.pointerId)
    start = {x:e.clientX,y:e.clientY,id:e.pointerId}
  })
  duo.addEventListener('pointercancel', () => { start = null })
  duo.addEventListener('pointerup', e => {
    if (!start || e.pointerId !== start.id) return
    const distance = e.clientX-start.x
    if (Math.abs(distance) > Math.max(35, Math.abs(e.clientY-start.y))) changePair(distance < 0 ? 1 : -1)
    start = null
  })

  const points = [
    [[4,10,1.7],[33,8,1.3],[38,21,2.3],[2,37,1.2],[33,36,1.4],[53,22,1.2],[46,63,2.1],[74,73,2.5],[88,47,1.6],[26,78,1.6],[72,44,1.4],[54,86,1.7]],
    [[14,28,3],[87,37,2],[34,17,2],[26,51,2],[74,43,2],[69,80,2],[34,76,3],[44,45,1.6],[58,60,2.2],[84,61,4],[15,60,4]]
  ]
  document.querySelectorAll('.sparkles').forEach((layer,j) => {
    for (const [i,[x,y,size]] of points[j].entries()) {
      const star = document.createElementNS('http://www.w3.org/2000/svg','svg')
      star.style.cssText = '--x:'+x+'%;--y:'+y+'%;--s:clamp(14px,'+size+'vw,50px);--delay:-'+(i*1.27)+'s'
      const use = document.createElementNS(star.namespaceURI,'use')
      use.setAttribute('href', '#star')
      star.append(use)
      layer.append(star)
    }
  })
})()
