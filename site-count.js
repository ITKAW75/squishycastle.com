// Aggregate website counters only. No user or session identifier.
(() => {
  'use strict'
  try {
    const root = 'https://squishycastle.com'
    const page = document.currentScript?.dataset.page
    if (!page || location.origin !== root || self !== top ||
        navigator.webdriver || navigator.globalPrivacyControl ||
        ['1', 'yes'].includes(navigator.doNotTrack) || window.doNotTrack === '1' ||
        /bot\b|facebookexternalhit|facebot|meta-external|preview|crawler|spider|headlesschrome/i.test(navigator.userAgent)) return
    if (location.pathname.replace(/index\.html$/, '') !== (page === 'home' ? '/' : '/' + page + '/')) return

    function sourceLabel() {
      // Only recognize fixed tags. Never send a URL, click ID, search term or referrer.
      const tag = new URLSearchParams(location.search)
      if (tag.get('utm_source') === 'facebook') {
        return tag.get('utm_campaign') === 'christmas2026' ? 'christmas_fb' : 'facebook'
      }
      if (!document.referrer) return 'direct'
      try {
        const host = new URL(document.referrer).hostname.toLowerCase()
        const from = name => host === name || host.endsWith('.' + name)
        if (from('squishycastle.com')) return 'internal'
        if (from('facebook.com') || from('fb.com') || from('messenger.com')) return 'facebook'
        if (from('instagram.com')) return 'instagram'
        if (from('reddit.com') || from('redd.it')) return 'reddit'
        if (from('verdantisles.com')) return 'studio'
        if (from('google.com') || /^([a-z0-9-]+\.)*google\.(?:[a-z]{2}|(?:com|co)\.[a-z]{2})$/.test(host)) return 'google'
        if (from('bing.com')) return 'bing'
        return 'other'
      } catch { return 'direct' }
    }

    const source = sourceLabel()
    function count(action) {
      try {
        fetch('https://wgkhaaqfmxrmdfllslth.supabase.co/rest/v1/rpc/castle_site_count', {
          method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
          cache: 'no-store', redirect: 'error', keepalive: true,
          headers: {'Content-Type': 'application/json', apikey: 'sb_publishable_dW0NVqV67w4m8GtcUTUe7Q_eZkD1OYZ'},
          body: JSON.stringify({p_page: page, p_action: action, p_source: source})
        }).catch(() => {})
      } catch { /* Counting must never interrupt a visit. */ }
    }

    function recordView() {
      if (document.visibilityState !== 'visible' || document.prerendering) return
      document.removeEventListener('visibilitychange', recordView)
      document.removeEventListener('prerenderingchange', recordView)
      count('view')
    }
    document.addEventListener('visibilitychange', recordView)
    document.addEventListener('prerenderingchange', recordView)
    recordView()

    // Web game and Playroom count only the public page opening.
    if (page === 'play' || page === 'playroom') return
    document.addEventListener('click', event => {
      const a = event.target.closest?.('a[href]')
      if (!a || !event.isTrusted || a.origin !== root) return
      if (a.pathname === '/play/' || a.pathname === '/play/index.html') count('play_click')
      else if (a.pathname === '/trailer.mp4') count('trailer')
      else if (a.pathname === '/download/SquishyCastle-Setup-x64.exe') count('windows')
      else if (a.pathname === '/download/SquishyCastle-x86_64.flatpak') count('linux')
      else if (a.pathname.endsWith('.pdf')) count('pdf')
    }, {capture: true, passive: true})
  } catch { /* Unsupported browsers can still play. */ }
})()
