(() => {
  const finder = document.getElementById('finder')
  const field = document.getElementById('lookup')
  const status = document.getElementById('matches')
  const levels = Array.from(document.querySelectorAll('details.land'))
  let before = null
  function filter() {
    const query = field.value.trim().toLowerCase().replace(/\s+/g,' ')
    if (query && !before) before = levels.map(level => level.open)
    let total = 0
    levels.forEach((level, i) => {
      let count = 0
      level.querySelectorAll('[data-lookup]').forEach(card => {
        card.hidden = !card.dataset.lookup.includes(query)
        if (!card.hidden) count++
      })
      level.hidden = !count
      if (query) level.open = !!count
      else if (before) level.open = before[i]
      total += count
    })
    if (!query) before = null
    status.textContent = !query ? '' : total ? total + (total === 1 ? ' pair found' : ' pairs found') : 'No match yet. Try a friend’s name, like Frost.'
  }
  field.addEventListener('input',filter)
  document.getElementById('reset').addEventListener('click',() => {
    field.value = ''
    filter()
    field.focus({preventScroll:true})
  })
  finder.hidden = false
  filter()
})()
