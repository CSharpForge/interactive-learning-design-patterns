import type { Chip, Lesson, Params, Status, Step } from '../story/types'
import { chip, classBlock, code, fleet, lineNos, m, route, stack } from './helpers'
import strategySrc from './code/strategy.cs?raw'
import strategySwitchSrc from './code/strategy-switch.cs?raw'
import templateSrc from './code/template.cs?raw'
import templateCopySrc from './code/template-copy.cs?raw'
import stateSrc from './code/state.cs?raw'
import stateFlagsSrc from './code/state-flags.cs?raw'
import commandSrc from './code/command.cs?raw'
import commandDirectSrc from './code/command-direct.cs?raw'
import iteratorSrc from './code/iterator.cs?raw'
import iteratorDirectSrc from './code/iterator-direct.cs?raw'

/* ---------- 15: strategy ---------- */

/** Players in sign-up order, with score and best time in seconds. */
const PLAYERS = [
  { id: 'ana', score: 1200, time: 190 },
  { id: 'ben', score: 950, time: 160 },
  { id: 'cy', score: 1400, time: 235 },
  { id: 'dee', score: 1100, time: 175 },
]
type PlayerRow = (typeof PLAYERS)[number]
const ORDERS: Record<string, { Name: string; sort: (a: PlayerRow, b: PlayerRow) => number; value: (p: PlayerRow) => string }> = {
  score: { Name: 'ByScore', sort: (a, b) => b.score - a.score, value: (p) => p.score.toLocaleString('en-US') },
  time: { Name: 'ByTime', sort: (a, b) => a.time - b.time, value: (p) => `${Math.floor(p.time / 60)}:${String(p.time % 60).padStart(2, '0')}` },
  name: { Name: 'ByName', sort: (a, b) => a.id.localeCompare(b.id), value: () => '' },
}
const NEXT: Record<string, string> = { score: 'time', time: 'name', name: 'score' }

/** Player ids in the order a strategy ranks them. */
export const ranked = (order: string) => [...PLAYERS].sort(ORDERS[order].sort).map((p) => p.id)

function strategyCode(p: Params): string {
  const key = ORDERS[String(p.order)] ? String(p.order) : 'score'
  return p.useStrategy === true
    ? strategySrc.replace('board.Ranked(new ByScore())', `board.Ranked(new ${ORDERS[key].Name}())`)
    : strategySwitchSrc.replace('board.Ranked("score")', `board.Ranked("${key}")`)
}

function strategyStory(p: Params): Step[] {
  const on = p.useStrategy === true
  const key = ORDERS[String(p.order)] ? String(p.order) : 'score'
  const { Name } = ORDERS[key]
  const src = strategyCode(p)
  const steps: Step[] = []
  let orders = 3, edits = 0

  const rankChips = (order: string, status: Status) => (ids: string[]) =>
    ids.map((id, i) => {
      const v = ORDERS[order].value(PLAYERS.find((x) => x.id === id)!)
      return { id, status, chip: v ? chip('chips.rankValue', { n: i + 1, v }) : chip('chips.rank', { n: i + 1 }) }
    })
  const push = (key2: string, tag: Step['tag'], hub: Status, hubChip: Chip | undefined, parts: { id: string; status?: Status; chip?: Chip }[], lines: number[], params: Record<string, string | number> = {}) =>
    steps.push({
      key: key2, tag, lines,
      scene: fleet('board', hub, { chip: hubChip }, parts.map((x) => ({ ...x, traffic: hub === 'running' ? 1 : 0 }))),
      metrics: [m('orders', orders, 'count', 'ok'), m('boardEdits', edits, 'count', edits ? 'fail' : 'ok')],
      params: { order: `t:lessons.strategy.controls.order.options.${key}`, ...params },
    })
  const signup = PLAYERS.map((x) => ({ id: x.id }))

  push('players', 'trigger', 'idle', undefined, signup, lineNos(src, 'public record Player'))
  if (on) {
    push('pick', 'build', 'running', code(`new ${Name}()`), signup, lineNos(src, 'board.Ranked(new '))
    push('sort', 'build', 'running', code(`new ${Name}()`), rankChips(key, 'running')(ranked(key)), lineNos(src, 'copy.Sort(order);', `public class ${Name} `))
    push('ranked', 'result', 'ok', code(`new ${Name}()`), rankChips(key, 'ok')(ranked(key)), lineNos(src, 'public List<Player> Ranked(IComparer<Player> order)'))
    const other = NEXT[key]
    push('swap', 'idea', 'ok', code(`new ${ORDERS[other].Name}()`), rankChips(other, 'ok')(ranked(other)), lineNos(src, `public class ${ORDERS[other].Name} `), { other: `t:lessons.strategy.controls.order.options.${other}` })
    orders = 4
    push('add', 'deploy', 'ok', code('IComparer<Player>'), rankChips(key, 'ok')(ranked(key)), lineNos(src, ': IComparer<Player>'))
    push('why', 'idea', 'ok', code('IComparer<Player>'), rankChips(key, 'ok')(ranked(key)), lineNos(src, 'public List<Player> Ranked(IComparer<Player> order)'))
    return steps
  }
  push('pick', 'build', 'running', code(`"${key}"`), signup, lineNos(src, 'board.Ranked("'))
  push('switch', 'build', 'running', code(`"${key}"`), signup, lineNos(src, 'switch (order)', `case "${key}":`))
  push('ranked', 'result', 'ok', code(`"${key}"`), rankChips(key, 'ok')(ranked(key)), lineNos(src, `case "${key}":`))
  orders = 4
  edits = 1
  push('addHard', 'problem', 'fail', code('switch'), rankChips(key, 'ok')(ranked(key)), lineNos(src, 'switch (order)', 'case "', 'default: throw'))
  push('whyHard', 'idea', 'fail', code('switch'), rankChips(key, 'ok')(ranked(key)), lineNos(src, 'public List<Player> Ranked(string order)'))
  return steps
}

export const strategy: Lesson = {
  id: 'strategy',
  minutes: 3,
  controls: [
    { id: 'order', kind: 'select', options: ['score', 'time', 'name'] },
    { id: 'useStrategy', kind: 'toggle' },
  ],
  defaults: { order: 'score', useStrategy: true },
  story: strategyStory,
  code: { lang: 'C#', source: strategyCode },
}

/* ---------- 16: template method ---------- */

const FORMATS: Record<string, string> = { csv: 'CsvImporter', json: 'JsonImporter' }
export const ROWS = 3
export const BAD_ROWS = 1

const templateCode = (p: Params) => (p.useTemplate === true ? templateSrc : templateCopySrc)

function templateStory(p: Params): Step[] {
  const on = p.useTemplate === true
  const fmt = FORMATS[String(p.format)] ? String(p.format) : 'csv'
  const Fmt = FORMATS[fmt]
  const src = templateCode(p)
  const skips = !on && fmt === 'json'
  const ids = ['rText', 'parse', 'validate', 'save']
  const steps: Step[] = []
  const st: Record<string, Status> = {}
  let saved: number | null = null, bad: number | null = null
  const owner = (id: string) => (on && id !== 'parse' ? code('Importer') : code(Fmt))
  const chips = Object.fromEntries(ids.slice(1).map((id) => [id, owner(id)]))

  const push = (key: string, tag: Step['tag'], at: string, packet: string, lines: number[]) =>
    steps.push({
      key, tag, lines,
      scene: route(ids, { ...st }, at, packet, chips),
      metrics: [m('saved', saved, 'count', saved === null ? 'idle' : 'ok'), m('badSaved', bad, 'count', bad === null ? 'idle' : bad ? 'fail' : 'ok'), m('formatSteps', on ? 1 : skips ? 2 : 3, 'count', on ? 'ok' : 'fail')],
      params: { Fmt, rows: ROWS, good: ROWS - BAD_ROWS, bad: BAD_ROWS },
    })
  const mine = classBlock(src, `public class ${Fmt}`)
  const own = (needle: string) => lineNos(src, needle).filter((n) => mine.includes(n))

  st.rText = 'ok'
  push('import', 'trigger', 'rText', `${ROWS} × Row`, on ? lineNos(src, 'public int Import(string text)') : own('public int Import(string text)'))
  st.parse = 'running'
  push('parse', 'build', 'parse', `${ROWS} × Row`, on ? [...lineNos(src, 'var rows = Parse(text);'), ...classBlock(src, `public class ${Fmt}`).slice(1)] : own('var rows = '))
  st.parse = 'ok'
  if (skips) {
    st.validate = 'skipped'
    push('skipValidate', 'problem', 'validate', `${ROWS} × Row`, own('var rows = '))
  } else {
    st.validate = 'running'
    push('validate', 'test', 'validate', `${ROWS - BAD_ROWS} × Row`, on ? lineNos(src, 'var valid = rows.Where(Validate)', 'private static bool Validate') : own('var valid = '))
    st.validate = 'ok'
  }
  saved = skips ? ROWS : ROWS - BAD_ROWS
  bad = skips ? BAD_ROWS : 0
  st.save = skips ? 'fail' : 'ok'
  push('save', skips ? 'problem' : 'deploy', 'save', `${saved} × Row`, on ? lineNos(src, 'Save(valid);', 'private static void Save') : own('Console.WriteLine($"saved'))
  push(skips ? 'resultBad' : 'result', skips ? 'problem' : 'result', 'save', `${saved} × Row`, on ? lineNos(src, 'return valid.Count;') : own('return '))
  if (on) {
    push('add', 'deploy', 'save', `${saved} × Row`, lineNos(src, 'protected abstract List<Row> Parse(string text);'))
    push('why', 'idea', 'save', `${saved} × Row`, lineNos(src, 'public int Import(string text)', 'var rows = Parse(text);', 'var valid = rows.Where(Validate)', 'Save(valid);'))
  } else {
    push('copies', 'problem', 'save', `${saved} × Row`, lineNos(src, 'public int Import(string text)'))
    push('whyHard', 'idea', 'save', `${saved} × Row`, lineNos(src, 'var rows = '))
  }
  return steps
}

export const templateMethod: Lesson = {
  id: 'template-method',
  minutes: 3,
  controls: [
    { id: 'format', kind: 'select', options: ['csv', 'json'] },
    { id: 'useTemplate', kind: 'toggle' },
  ],
  defaults: { format: 'csv', useTemplate: true },
  story: templateStory,
  code: { lang: 'C#', source: templateCode },
}

/* ---------- 17: state ---------- */

const STAGES = ['pending', 'paid', 'shipped']
const stateCode = (p: Params) => (p.useState === true ? stateSrc : stateFlagsSrc)

function stateStory(p: Params): Step[] {
  const on = p.useState === true
  const at = STAGES.includes(String(p.cancelAt)) ? String(p.cancelAt) : 'shipped'
  const src = stateCode(p)
  const ids = ['sPending', 'sPaid', 'sShipped', 'sCancelled']
  const steps: Step[] = []
  const st: Record<string, Status> = {}
  const chips: Record<string, Chip | undefined> = {}
  let bad = 0, refunds = 0, checks: number | null = null
  const ORDER = '#1042'

  const push = (key: string, tag: Step['tag'], node: string, lines: number[]) =>
    steps.push({
      key, tag, lines,
      scene: route(ids, { ...st }, node, ORDER, { ...chips }),
      metrics: [m('badMoves', bad, 'count', bad ? 'fail' : 'ok'), m('refunds', refunds, 'count', refunds ? 'ok' : 'idle'), m('statusChecks', checks, 'count', checks === null ? 'idle' : checks ? 'fail' : 'ok')],
      params: { stage: `t:lessons.state.controls.cancelAt.options.${at}` },
    })

  st.sPending = 'running'
  push('states', 'trigger', 'sPending', on ? lineNos(src, 'public interface IOrderState', 'public IOrderState State') : lineNos(src, 'public string Status'))
  let current = 'sPending'
  if (at !== 'pending') {
    st.sPending = 'ok'
    st.sPaid = 'running'
    current = 'sPaid'
    push('pay', 'build', 'sPaid', on ? lineNos(src, 'public IOrderState Pay() => new Paid();') : lineNos(src, 'Status = "paid";'))
  }
  if (at === 'shipped') {
    st.sPaid = 'ok'
    st.sShipped = 'running'
    current = 'sShipped'
    push('ship', 'build', 'sShipped', on ? lineNos(src, 'public IOrderState Ship() => new Shipped();') : lineNos(src, 'Status = "shipped";'))
  }
  st[current] = 'ok'
  const cancelLines = on
    ? lineNos(src, at === 'pending' ? 'public IOrderState Cancel() => new Cancelled();' : at === 'paid' ? 'Payments.Refund(); return new Cancelled();' : 'Already shipped: start a return')
    : lineNos(src, 'if (Status == "paid") Payments.Refund();', 'Status = "cancelled";')
  if (at === 'shipped' && on) {
    st.sCancelled = 'skipped'
    chips.sShipped = code('InvalidOperationException')
    push('cancelRefused', 'result', 'sShipped', cancelLines)
  } else {
    if (at === 'paid') refunds = 1
    if (at === 'shipped') { bad = 1; st.sShipped = 'fail' }
    st.sCancelled = at === 'shipped' ? 'fail' : 'ok'
    push(at === 'shipped' ? 'cancelBad' : at === 'paid' ? 'cancelPaid' : 'cancelPending', at === 'shipped' ? 'problem' : 'result', 'sCancelled', cancelLines)
  }
  const node = at === 'shipped' && on ? 'sShipped' : 'sCancelled'
  checks = on ? 0 : 3
  if (on) {
    const cls = { pending: 'Pending', paid: 'Paid', shipped: 'Shipped' }[at]!
    push('rules', 'idea', node, classBlock(src, `public class ${cls} `))
    push('add', 'deploy', node, classBlock(src, 'public class Shipped '))
    push('why', 'idea', node, lineNos(src, 'public void Cancel() => State = State.Cancel();'))
  } else {
    push('rulesHard', 'problem', node, lineNos(src, 'if (Status', 'Status = "cancelled";'))
    push('addHard', 'problem', node, lineNos(src, 'public void Pay()', 'public void Ship()', 'public void Cancel()'))
    push('whyHard', 'idea', node, lineNos(src, 'public string Status'))
  }
  return steps
}

export const state: Lesson = {
  id: 'state',
  minutes: 3,
  controls: [
    { id: 'cancelAt', kind: 'select', options: STAGES },
    { id: 'useState', kind: 'toggle' },
  ],
  defaults: { cancelAt: 'shipped', useState: true },
  story: stateStory,
  code: { lang: 'C#', source: stateCode },
}

/* ---------- 18: command ---------- */

const RUNS = [
  { id: 'h1', arg: '"Hi"', label: 'TypeText("Hi")', Name: 'TypeText', call: 'editor.Run(new TypeText("Hi"));', direct: 'editor.TypeText("Hi");', undo: 'doc.Text = doc.Text[..^text.Length];', text: 'Hi' },
  { id: 'h2', arg: '" there"', label: 'TypeText(" there")', Name: 'TypeText', call: 'editor.Run(new TypeText(" there"));', direct: 'editor.TypeText(" there");', undo: 'doc.Text = doc.Text[..^text.Length];', text: 'Hi there' },
  { id: 'h3', arg: '', label: 'MakeUpper()', Name: 'MakeUpper', call: 'editor.Run(new MakeUpper());', direct: 'editor.MakeUpper();', undo: 'doc.Text = before;', text: 'HI THERE' },
]

const commandCode = (p: Params) => (p.useCommand === true ? commandSrc : commandDirectSrc)

function commandStory(p: Params): Step[] {
  const on = p.useCommand === true
  const undos = Math.max(0, Math.min(3, Number(p.undos)))
  const src = commandCode(p)
  const ids = ['h3', 'h2', 'h1', 'docText']
  const steps: Step[] = []
  const st: Record<string, Status> = {}
  const chips: Record<string, Chip | undefined> = {}
  let size = 0, undone = 0

  const push = (key: string, tag: Step['tag'], lines: number[], text?: string, params: Record<string, string | number> = {}) =>
    steps.push({
      key, tag, lines, text,
      scene: stack(ids, { ...st }, { ...chips }),
      metrics: [m('history', size, 'count', size ? 'ok' : on ? 'idle' : 'fail'), m('undone', undone, 'count', undone ? 'ok' : 'idle')],
      params: { undos, ...params },
    })

  RUNS.forEach((r, i) => {
    for (const x of RUNS.slice(0, i)) if (on) st[x.id] = 'ok'
    if (on) { st[r.id] = 'running'; chips[r.id] = r.arg ? code(r.arg) : undefined; size++ }
    st.docText = 'ok'
    chips.docText = code(`"${r.text}"`)
    push(`run${i + 1}`, i ? 'build' : 'trigger', on ? lineNos(src, r.call, ...(i ? [] : ['public void Run('])) : lineNos(src, r.direct), on ? 'run' : 'runDirect', { cmd: r.label, text: r.text })
  })
  for (const x of RUNS) if (on) st[x.id] = 'ok'
  if (on) {
    for (let k = 0; k < undos; k++) {
      const r = RUNS[RUNS.length - 1 - k]
      st[r.id] = 'skipped'
      size--
      undone++
      const text = k + 1 < RUNS.length ? RUNS[RUNS.length - 2 - k].text : ''
      chips.docText = code(`"${text}"`)
      push(`undo${k + 1}`, 'result', lineNos(src, 'public void Undo() {', r.undo), 'undo', { cmd: r.label, text })
    }
    push('queue', 'idea', lineNos(src, 'private readonly Stack<ICommand> history'))
    push('why', 'idea', lineNos(src, 'public interface ICommand'))
    return steps
  }
  st.docText = 'fail'
  push('undoHard', 'problem', lineNos(src, 'public void Undo() => throw'))
  push('whyHard', 'idea', lineNos(src, 'public void TypeText(string text)', 'public void MakeUpper()'))
  return steps
}

export const command: Lesson = {
  id: 'command',
  minutes: 3,
  controls: [
    { id: 'undos', kind: 'slider', min: 0, max: 3, step: 1, unit: 'count' },
    { id: 'useCommand', kind: 'toggle' },
  ],
  defaults: { undos: 2, useCommand: true },
  story: commandStory,
  code: { lang: 'C#', source: commandCode },
}

/* ---------- 19: iterator ---------- */

const SONGS = ['song1', 'song2', 'song3', 'song4', 'song5']
const STORES: Record<string, { cls: string; yields: string; play: string; loop: string; where: (i: number) => string }> = {
  array: { cls: 'ArrayPlaylist', yields: 'yield return songs[i];', play: 'PlayArray', loop: 'Console.WriteLine(songs[i]);', where: (i) => `[${i}]` },
  linked: { cls: 'LinkedPlaylist', yields: 'yield return song.Title;', play: 'PlayLinked', loop: 'Console.WriteLine(song.Title);', where: (i) => (i ? '.Next' : 'first') },
  folders: { cls: 'FolderPlaylist', yields: 'foreach (var song in folder.Songs) yield return song;', play: 'PlayFolders', loop: 'PlayFolders(sub);', where: (i) => (i < 2 ? 'Rock/' : 'Jazz/') },
}

const iteratorCode = (p: Params) => (p.useIterator === true ? iteratorSrc : iteratorDirectSrc)

function iteratorStory(p: Params): Step[] {
  const on = p.useIterator === true
  const key = STORES[String(p.storage)] ? String(p.storage) : 'linked'
  const store = STORES[key]
  const src = iteratorCode(p)
  const steps: Step[] = []
  const st: Record<string, Status> = {}
  const chips = Object.fromEntries(SONGS.map((id, i) => [id, code(store.where(i))]))
  let visited = 0
  const loops = on ? 1 : 3

  const push = (key2: string, tag: Step['tag'], at: string, lines: number[]) =>
    steps.push({
      key: key2, tag, lines,
      scene: route(SONGS, { ...st }, at, 'foreach', chips),
      metrics: [m('visited', visited, 'count', visited ? 'ok' : 'idle'), m('playerLoops', loops, 'count', loops > 1 ? 'fail' : 'ok')],
      params: { storage: `t:lessons.iterator.controls.storage.options.${key}`, cls: store.cls, play: store.play },
    })
  const visit = (n: number) => { for (let i = 0; i < SONGS.length; i++) st[SONGS[i]] = i < n - 1 ? 'ok' : i === n - 1 ? 'running' : 'idle'; visited = n }

  push('start', 'trigger', 'song1', on ? lineNos(src, 'public static void PlayAll') : lineNos(src, `public static void ${store.play}`))
  if (on) {
    push('ask', 'build', 'song1', lineNos(src, `public class ${store.cls}`, 'public IEnumerator<string> GetEnumerator()'))
    visit(1)
    push('first', 'build', 'song1', lineNos(src, 'foreach (var title in playlist)', store.yields))
    visit(2)
    push('next', 'build', 'song2', lineNos(src, store.yields))
    visit(5)
    st.song5 = 'ok'
    push('rest', 'result', 'song5', lineNos(src, 'Console.WriteLine(title);'))
    push('swap', 'idea', 'song5', lineNos(src, 'public static void PlayAll', ': IEnumerable<string>'))
    push('why', 'idea', 'song5', lineNos(src, 'foreach (var title in playlist)'))
    return steps
  }
  visit(1)
  push('loop', 'build', 'song1', lineNos(src, store.loop))
  visit(5)
  st.song5 = 'ok'
  push('rest', 'result', 'song5', lineNos(src, store.loop))
  push('other', 'problem', 'song5', lineNos(src, 'public static void Play'))
  push('whyHard', 'idea', 'song5', lineNos(src, 'public Song? Next', 'public List<Folder> Folders'))
  return steps
}

export const iterator: Lesson = {
  id: 'iterator',
  minutes: 3,
  controls: [
    { id: 'storage', kind: 'select', options: ['array', 'linked', 'folders'] },
    { id: 'useIterator', kind: 'toggle' },
  ],
  defaults: { storage: 'linked', useIterator: true },
  story: iteratorStory,
  code: { lang: 'C#', source: iteratorCode },
}
