// Accept only game fields, rebuilt from primitive values. Never merge the source
// into game state or pass through extra fields, identifiers or storage keys.
function normalizeCastleSave(data) {
  'use strict'
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const legacy = data.version === undefined
  if (!legacy && data.version !== 1 && data.version !== 2) return null

  const {cleared, board} = data
  if (!Number.isInteger(cleared) || cleared < 0 || cleared > 28) return null
  if (!Number.isInteger(data.wave) || data.wave < 0 || data.wave > 27 || data.wave > cleared) return null
  // Old one-level saves wrap to zero after wave eight. Current saves may be
  // on any earlier wave, including the first wave after winning the game.
  const wave = legacy && cleared === 8 ? 8 : data.wave
  const starts = [0,8,13,18,23]
  const level = starts.filter(start => start <= wave).length - 1
  const unlocks = [0,0,0,0,0,0,1,2,3,4,3,7,6,5,7,6,9,10,11,12,14,15,16,17,19,20,21,22,24,25,26,27]
  const earned = id => Number.isInteger(id) && id >= 0 && id < unlocks.length && unlocks[id] <= cleared
  const validBoard = (slots, stage) => Array.isArray(slots) &&
    slots.length === (stage === 0 ? 9 : 11) && slots.every(id => id === null || earned(id))
  const current = legacy && cleared === 8 && Array.isArray(board) && board.length === 9
    ? [...board, null, null] : board
  if (!validBoard(current, level)) return null

  const {rosters: teams = {}, tray = [0,1,2,3,4,5], muted = false, help = true} = data
  if (!teams || typeof teams !== 'object' || Array.isArray(teams)) return null
  const rosters = {}
  for (const [key,team] of Object.entries(teams)) {
    if (!/^[0-4]$/.test(key) || starts[key] > cleared || !validBoard(team, Number(key))) return null
    rosters[key] = team.slice()
  }
  if (!Array.isArray(tray) || tray.length !== 6 || new Set(tray).size !== 6 || !tray.every(earned)) return null
  const pick = data.pick === undefined ? tray[0] : data.pick
  if (!tray.includes(pick) || typeof muted !== 'boolean' || typeof help !== 'boolean') return null
  return {version:2, rosters, wave, cleared, board:current.slice(), muted, help, tray:tray.slice(), pick}
}
