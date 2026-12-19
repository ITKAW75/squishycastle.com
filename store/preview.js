'use strict'
const back = document.getElementById('back')
const photo = document.getElementById('photo')
const gallery = document.getElementById('gallery')
const photos = Array.from(gallery.querySelectorAll('button'))
const caption = document.querySelector('figcaption')
const lightbox = document.getElementById('lightbox')
const full = document.getElementById('full')
const enlarge = document.getElementById('enlarge')
const captions = [
  caption.textContent,
  'The idea is soft, one-piece foam that slowly springs back into shape.',
  'Rosie’s Heart Sparks card, number 001.',
  'Pair Rosie with Glimmer for Glitter Hearts in the game.',
  'Box artwork in progress. Age guidance and safety labels are still pending.'
]
const closePreview = () => window.parent.postMessage('castle:close-preview', location.origin)
if (window.parent !== window) {
  back.querySelector('span').textContent = 'Back to game'
  back.addEventListener('click', event => {
    event.preventDefault()
    closePreview()
  })
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !lightbox.open) {
      event.preventDefault()
      closePreview()
    }
  })
}
const firstAlt = photo.alt
photos.forEach((button, index) => {
  button.addEventListener('click', () => {
    const art = button.querySelector('img')
    photo.alt = art.alt || firstAlt
    photo.src = art.src
    photo.classList.toggle('portrait', index > 1)
    caption.textContent = captions[index]
    photos.forEach(b => b.setAttribute('aria-pressed', String(b === button)))
  })
})
gallery.hidden = false
enlarge.hidden = false
enlarge.addEventListener('click', () => {
  full.src = photo.src
  full.alt = photo.alt
  lightbox.showModal()
})
document.getElementById('dismiss').addEventListener('click', () => lightbox.close())
lightbox.addEventListener('click', event => {
  if (event.target === lightbox) lightbox.close()
})
if (window.parent !== window) window.parent.postMessage('castle:preview-ready', location.origin)
