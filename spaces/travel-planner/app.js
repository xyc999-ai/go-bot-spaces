const $ = id => document.getElementById(id)
const defaults = {
  destination: 'Kyoto', dates: 'May 12 — 16', notes: 'Take the slow train. Find a tiny coffee shop. Stay for sunset.',
  days: [
    { title: 'Ease into the city', stops: [{ name: 'Nishiki Market', note: 'A slow lunch, a little of everything' }, { name: 'Kamo River', note: 'Follow the water, find a quiet spot' }, { name: 'Gion after dark', note: 'Lantern-lit streets and no fixed plans' }] },
    { title: 'A little further afield', stops: [{ name: 'Arashiyama', note: 'Leave early for the bamboo paths' }, { name: 'A riverside café', note: 'Make time for a long afternoon' }] },
    { title: 'Take the scenic way', stops: [{ name: 'Fushimi Inari', note: 'Keep walking past the crowds' }] }
  ], packing: [{ name: 'Passport & travel documents', done: false }, { name: 'A good pair of walking shoes', done: false }, { name: 'Camera & a spare battery', done: false }, { name: 'A little room in your suitcase', done: false }]
}
let state = structuredClone(defaults), base = {}, selectedDay = 0, ready = false, timer, saving = false, revision = 0
const sdk = window.goBotSpace
const el = (tag, className, text) => { const node = document.createElement(tag); node.className = className; if (text !== undefined) node.textContent = text; return node }
function changed() {
  if (!ready) return
  revision++
  $('save-status').textContent = sdk ? 'Saving…' : 'Preview · not saved'
  clearTimeout(timer); timer = setTimeout(save, 400)
}
async function save() {
  if (!sdk || !ready || saving) return
  saving = true
  const current = revision, snapshot = structuredClone(state)
  try {
    await sdk.data.write({ ...base, tripPlanner: snapshot })
    $('save-status').textContent = current === revision ? 'Saved to your space' : 'Saving…'
  } catch {
    $('save-status').textContent = 'Not saved · tap to retry'
    $('save-status').onclick = save
    saving = false
    return
  }
  saving = false; $('save-status').onclick = null
  if (current !== revision) void save()
}
function render() {
  $('destination').value = state.destination; $('dates').value = state.dates; $('notes').value = state.notes
  $('place-count').textContent = state.days.reduce((n, day) => n + day.stops.length, 0) + ' places to wander'
  $('days').replaceChildren(...state.days.map((day, i) => {
    const button = el('button'); button.type = 'button'; button.setAttribute('aria-current', String(selectedDay === i))
    button.append(el('span', '', String(i + 1).padStart(2, '0')), document.createTextNode('Day ' + (i + 1)))
    button.onclick = () => { selectedDay = i; render() }; return button
  }))
  const day = state.days[selectedDay]
  $('day-caption').textContent = 'DAY ' + String(selectedDay + 1).padStart(2, '0'); $('day-title').textContent = day.title
  $('stops').replaceChildren(...day.stops.map((stop, i) => {
    const row = el('div', 'stop'), body = el('div', 'stop-body'), remove = el('button', 'remove', 'Remove')
    body.append(el('div', 'stop-title', stop.name), el('div', 'stop-note', stop.note || 'A little room for discovery'))
    remove.type = 'button'; remove.setAttribute('aria-label', 'Remove ' + stop.name)
    remove.onclick = () => { day.stops.splice(i, 1); render(); changed() }
    row.append(el('span', 'stop-number', String(i + 1).padStart(2, '0')), body, remove); return row
  }))
  $('packing').replaceChildren(...state.packing.map(item => {
    const label = el('label', 'packing-item'), check = document.createElement('input'); check.type = 'checkbox'; check.checked = item.done
    check.onchange = () => { item.done = check.checked; renderPackingCount(); changed() }
    label.append(check, el('span', '', item.name)); return label
  }))
  renderPackingCount()
}
function renderPackingCount() { $('packing-count').textContent = `${state.packing.filter(p => p.done).length} / ${state.packing.length}` }
async function load() {
  ready = false; $('error').hidden = true; $('save-status').textContent = 'Loading…'
  document.querySelectorAll('input,textarea,form button').forEach(node => node.disabled = true)
  try {
    if (sdk) {
      const result = await sdk.data.read(); base = result.value
      if (base.tripPlanner) state = base.tripPlanner
    }
    render(); ready = true
    $('save-status').textContent = sdk ? 'Your own little space' : 'Preview · not saved'
  } catch { $('error').hidden = false; $('save-status').textContent = 'Could not load trip' }
  document.querySelectorAll('input,textarea,form button').forEach(node => node.disabled = !ready)
}
for (const name of ['destination', 'dates', 'notes']) $(name).addEventListener('input', event => { state[name] = event.target.value; changed() })
$('add-stop').onsubmit = event => { event.preventDefault(); const name = $('new-stop').value.trim(); if (!ready || !name) return; state.days[selectedDay].stops.push({ name, note: '' }); $('new-stop').value = ''; render(); changed() }
$('add-packing').onsubmit = event => { event.preventDefault(); const name = $('new-packing').value.trim(); if (!ready || !name) return; state.packing.push({ name, done: false }); $('new-packing').value = ''; render(); changed() }
$('retry').onclick = load
void load()
