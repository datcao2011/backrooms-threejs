// Level picker UI: search box, survival-class filter and the scrolling level
// list inside the START panel, plus the dossier of the selected level.
//
// All content comes from src/ui/levelCatalog.js — this file only renders it and
// answers two questions: which levels are visible (search AND class filter) and
// which one is selected. main.js owns what "selected" means (it swaps the live
// world behind the menu); the picker just reports `onSelect(id, reason)`.
//
// Keyboard safety: a focused text field must never drive the game, so the
// search box swallows its own keydowns and PCControls ignores events that
// originate in an editable element (see PCControls.js). Escape clears the
// search first and only closes the panel once the field is already empty.

import {
  LEVEL_CATALOG, LEVEL_BY_ID, DEFAULT_LEVEL_ID, CLASS_FILTERS, CLASS_META,
  CLASS_SOURCE, classKey, classMeta, styleTitle
} from './levelCatalog.js'

const $ = (id) => document.getElementById(id)

// lowercase, accent- and punctuation-free: "Level 2", "LEVEL2" and "level 2"
// all collapse to the same tokens
const normalize = (value) => String(value || '')
  .toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim()

const FILLER = new Set(['level', 'levels', 'lvl', 'lv', 'l', 'the', 'no', 'number'])

// "2" / "level 2" / "lvl2" → number match on the level number (prefix, so "15"
// finds Level 154); "bumper" → name/alias match. Every token has to hit.
function matchesQuery(level, query) {
  if (!query) return true
  // "level2" / "lvl2" / "lv 2" all mean the number 2
  const tokens = query.split(' ')
    .map((token) => token.replace(/^(?:levels?|lvl|lv)(?=\d)/, ''))
    .filter((token) => token && !FILLER.has(token))
  if (!tokens.length) return true // just "level" / "the" — show everything
  const num = String(level.num)
  const text = normalize(`${level.name} ${(level.aliases || []).join(' ')}`)
  return tokens.every((token) => text.includes(token) || num.startsWith(token))
}

function matchesClass(level, filter) {
  return filter === 'all' || classKey(level.cls) === filter
}

// `onEnter` is the ENTER key: the picker owns the keyboard while the START
// panel is up, so it is the only place that can turn Enter into "open this
// level" no matter which row (or the search box) happens to hold the focus.
export function initLevelSelect({ initial = DEFAULT_LEVEL_ID, onSelect = () => {}, onEnter = () => {} } = {}) {
  const els = {
    search: $('lvlSearch'),
    searchClear: $('lvlSearchClear'),
    chips: $('classChips'),
    list: $('lvlList'),
    empty: $('lvlEmpty'),
    emptyMsg: $('lvlEmptyMsg'),
    reset: $('lvlResetFilters'),
    source: $('lvlClassSource'),
    title: $('titleH1'),
    sub: $('titleSub'),
    badge: $('classBadge'),
    quote: $('titleQuote'),
    objective: $('titleObj'),
    rating: $('diffList'),
    wiki: $('lvlWiki')
  }

  let query = ''
  let classFilter = 'all'
  let selectedId = LEVEL_BY_ID[initial] ? initial : DEFAULT_LEVEL_ID
  const rows = new Map()

  // ---- class filter chips (one per class actually present in the catalogue) --
  const present = new Set(LEVEL_CATALOG.map((lvl) => classKey(lvl.cls)))
  const chipKeys = CLASS_FILTERS.filter((key) => key === 'all' || present.has(key))
  const chipButtons = new Map()
  for (const key of chipKeys) {
    const meta = key === 'all' ? null : CLASS_META[key]
    const count = key === 'all'
      ? LEVEL_CATALOG.length
      : LEVEL_CATALOG.filter((lvl) => classKey(lvl.cls) === key).length
    const chip = document.createElement('button')
    chip.type = 'button'
    chip.className = 'classChip'
    chip.dataset.cls = key
    chip.textContent = key === 'all' ? 'ALL' : key === 'unknown' ? '?' : key
    chip.title = `${key === 'all' ? 'All classes' : meta.label} — ${count} level${count === 1 ? '' : 's'}`
    chip.setAttribute('aria-pressed', String(key === classFilter))
    chip.setAttribute('aria-label',
      key === 'all' ? 'Show all levels' : `Show only survival class ${key === 'unknown' ? 'unknown' : key}`)
    if (meta) chip.style.setProperty('--class-color', meta.color)
    chip.addEventListener('click', () => {
      classFilter = key
      render()
      chip.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    })
    els.chips.appendChild(chip)
    chipButtons.set(key, chip)
  }

  // ---- level rows ---------------------------------------------------------
  // class-source credit: the last thing in the scrollable list, so it never
  // pushes the seed bar / ENTER off a short screen
  if (els.source) {
    els.source.innerHTML = `CLASS DATA — <a href="${CLASS_SOURCE.url}" target="_blank" rel="noopener noreferrer">${CLASS_SOURCE.label} ↗</a>`
  }

  for (const level of LEVEL_CATALOG) {
    const meta = classMeta(level.cls)
    const row = document.createElement('button')
    row.type = 'button'
    row.className = 'lvlRow'
    row.dataset.id = level.id
    row.style.setProperty('--class-color', meta.color)
    row.setAttribute('aria-pressed', 'false')
    row.title = `${level.name} — ${meta.label}`
    row.innerHTML = `
      <span class="lvlRowTop">
        <span class="lvlNum">LVL&nbsp;${level.num}</span>
        <span class="lvlRowName">${level.name}</span>
        <span class="classBadge">${meta.label}</span>
      </span>
      <span class="lvlRowSum">${level.summary}</span>`
    row.addEventListener('click', () => select(level.id))
    row.addEventListener('keydown', onRowKeydown)
    els.list.insertBefore(row, els.empty) // rows above the empty-state box
    rows.set(level.id, row)
  }

  // ---- behaviour ----------------------------------------------------------
  els.search.addEventListener('input', () => { query = normalize(els.search.value); render() })
  els.search.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (!els.search.value) return // empty field: let Escape close the panel
      e.preventDefault()
      e.stopPropagation() // keep the panel open: first Escape just clears
      setQuery('')
      return
    }
    // Enter in the search box opens the level the dossier shows — the same
    // promise the ENTER button makes, without having to reach for the mouse
    if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault()
      e.stopPropagation()
      onEnter()
      return
    }
    // never let a keystroke aimed at the field reach the game controls
    e.stopPropagation()
  })
  // iOS/Safari fire `search` for the native clear affordance
  els.search.addEventListener('search', () => { query = normalize(els.search.value); render() })
  els.searchClear.addEventListener('click', () => { setQuery(''); els.search.focus() })
  els.reset.addEventListener('click', () => {
    setQuery('')
    classFilter = 'all'
    render()
    els.search.focus()
  })

  function onRowKeydown(e) {
    // a focused row is a <button>, so Enter/Space would re-pick it and go no
    // further — the game never started and looked stuck on the title screen
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
      e.preventDefault()
      e.stopPropagation()
      select(e.currentTarget.dataset.id)
      onEnter()
      return
    }
    const step = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    e.stopPropagation()
    const visible = LEVEL_CATALOG.filter((lvl) => !rows.get(lvl.id).hidden)
    if (!visible.length) return
    const at = visible.findIndex((lvl) => lvl.id === e.currentTarget.dataset.id)
    const next = visible[(at + step + visible.length) % visible.length]
    rows.get(next.id).focus()
  }

  function setQuery(value) {
    els.search.value = value
    query = normalize(value)
    render()
  }

  // `reason`: 'pick' = the player chose this row; 'sync' = the filters moved the
  // selection onto the first visible level; 'init' = first paint, tell nobody.
  function select(id, { reason = 'pick' } = {}) {
    const level = LEVEL_BY_ID[id]
    if (!level) return
    selectedId = id
    const meta = classMeta(level.cls)
    els.title.innerHTML = `LEVEL&nbsp;${level.num}`
    els.sub.textContent = styleTitle(level.name)
    els.badge.textContent = meta.label
    els.badge.style.setProperty('--class-color', meta.color)
    els.badge.title = `Survival difficulty class — ${meta.label}`
    els.quote.textContent = level.quote
    els.objective.innerHTML = level.objective
    els.rating.textContent = level.rating.join('  ·  ')
    els.wiki.href = level.wiki
    els.wiki.title = `Level ${level.num} on the Backrooms Wikidot`
    for (const [lvlId, row] of rows) row.setAttribute('aria-pressed', String(lvlId === id))
    if (reason !== 'init') onSelect(id, reason)
  }

  function render() {
    const visible = LEVEL_CATALOG.filter((level) =>
      matchesQuery(level, query) && matchesClass(level, classFilter))
    const shownIds = new Set(visible.map((level) => level.id))
    for (const level of LEVEL_CATALOG) rows.get(level.id).hidden = !shownIds.has(level.id)
    const shown = visible.length
    // filtering must never leave the dossier pointing at a level the list has
    // filtered away — ENTER would then open something the player cannot see
    if (shown && !shownIds.has(selectedId)) select(visible[0].id, { reason: 'sync' })
    for (const [key, chip] of chipButtons) chip.setAttribute('aria-pressed', String(key === classFilter))
    els.searchClear.classList.toggle('hidden', !els.search.value)
    els.empty.classList.toggle('hidden', shown > 0)
    if (!shown) {
      // built as nodes, not innerHTML: the query is player input
      const classLabel = classFilter === 'all' ? '' : classFilter === 'unknown' ? 'CLASS UNKNOWN' : `CLASS ${classFilter}`
      const typed = els.search.value.trim()
      const parts = typed && classLabel ? [['NO ', false], [classLabel, true], [' LEVEL MATCHES ', false], [`“${typed}”`, true]]
        : typed ? [['NO LEVEL MATCHES ', false], [`“${typed}”`, true]]
          : [['NO LEVEL IN ', false], [classLabel, true]]
      els.emptyMsg.replaceChildren(...parts.map(([text, bold]) => {
        const node = document.createElement(bold ? 'b' : 'span')
        node.textContent = text
        return node
      }))
    }
  }

  select(selectedId, { reason: 'init' })
  render()

  return {
    select,
    render,
    get selected() { return selectedId },
    get filter() { return classFilter },
    get query() { return query }
  }
}
