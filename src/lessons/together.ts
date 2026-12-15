import type { Chip, Lesson, Params, Status, Step } from '../story/types'
import { block, chip, classBlock, code, dropLines, fleet, lineNos, m, route, stack, tree } from './helpers'
import observerSrc from './code/observer.cs?raw'
import observerDirectSrc from './code/observer-direct.cs?raw'
import chainSrc from './code/chain.cs?raw'
import chainChecksSrc from './code/chain-checks.cs?raw'
import mediatorSrc from './code/mediator.cs?raw'
import mediatorDirectSrc from './code/mediator-direct.cs?raw'
import mementoSrc from './code/memento.cs?raw'
import mementoDirectSrc from './code/memento-direct.cs?raw'
import visitorSrc from './code/visitor.cs?raw'
import visitorMethodsSrc from './code/visitor-methods.cs?raw'
import interpreterSrc from './code/interpreter.cs?raw'
import interpreterHardSrc from './code/interpreter-hardcoded.cs?raw'

/** Lines of `src` that contain `needle` and sit inside the top-level class whose declaration starts with `header`. */
const inClass = (src: string, header: string, ...needles: string[]) => {
  const own = classBlock(src, header)
  return lineNos(src, ...needles).filter((n) => own.includes(n))
}

/* ---------- 20: observer ---------- */

const SUBS = [
  { id: 'scoreboard', cls: 'Scoreboard', v: 'board', h: 'board.Show', call: 'board.Show(score);', param: 'Scoreboard board', handler: 'public void Show(' },
  { id: 'phoneApp', cls: 'PhoneApp', v: 'app', h: 'app.Push', call: 'app.Push(score);', param: 'PhoneApp app', handler: 'public void Push(' },
  { id: 'commentary', cls: 'Commentary', v: 'log', h: 'log.Record', call: 'log.Record(score);', param: 'Commentary log', handler: 'public void Record(' },
  { id: 'stats', cls: 'Stats', v: 'stats', h: 'stats.Count', call: 'stats.Count(score);', param: 'Stats stats', handler: 'public void Count(' },
]
const subCount = (p: Params) => Math.max(2, Math.min(4, Number(p.subscribers) || 3))

function observerCode(p: Params): string {
  const n = subCount(p)
  const used = SUBS.slice(0, n), gone = SUBS.slice(n)
  if (p.useEvents === true) {
    const src = observerSrc.replace('match.ScoreChanged -= stats.Count;', `match.ScoreChanged -= ${used[n - 1].h};`)
    return dropLines(src, gone.flatMap((s) => lineNos(src, `var ${s.v} = new ${s.cls}();`, `match.ScoreChanged += ${s.h};`)))
  }
  const src = observerDirectSrc
    .replace('public class Match(Scoreboard board, PhoneApp app, Commentary log, Stats stats)', `public class Match(${used.map((s) => s.param).join(', ')})`)
    .replace('new Match(new Scoreboard(), new PhoneApp(), new Commentary(), new Stats())', `new Match(${used.map((s) => `new ${s.cls}()`).join(', ')})`)
  return dropLines(src, gone.flatMap((s) => lineNos(src, s.call)))
}

function observerStory(p: Params): Step[] {
  const on = p.useEvents === true
  const n = subCount(p)
  const subs = SUBS.slice(0, n)
  const last = subs[n - 1]
  const src = observerCode(p)
  const steps: Step[] = []
  let notified = 0, edits = 0
  const parts: Record<string, { status: Status; chip?: Chip; traffic: number }> = Object.fromEntries(subs.map((s) => [s.id, { status: 'idle' as Status, traffic: 0 }]))

  const push = (key: string, tag: Step['tag'], hub: Status, hubChip: Chip | undefined, lines: number[]) =>
    steps.push({
      key, tag, lines,
      scene: fleet('match', hub, { chip: hubChip }, subs.map((s) => ({ id: s.id, ...parts[s.id] }))),
      metrics: [m('notified', notified, 'count', notified ? 'ok' : 'idle'), m('matchEdits', edits, 'count', edits ? 'fail' : 'ok')],
      params: { n, last: last.cls },
    })
  const set = (ids: string[], status: Status, c?: Chip, traffic = 0) => ids.forEach((id) => { parts[id] = { status, chip: c, traffic } })
  const all = subs.map((s) => s.id)

  if (on) {
    set(all, 'ok', code('+='))
    push('subscribe', 'trigger', 'idle', code('ScoreChanged'), lineNos(src, 'match.ScoreChanged += '))
  } else {
    set(all, 'ok')
    push('wired', 'trigger', 'idle', code('new Match(...)'), lineNos(src, 'public class Match(', 'var match = new Match('))
  }
  set(all, 'idle', on ? code('+=') : undefined)
  push('goal', 'build', 'running', code('1 - 0'), lineNos(src, 'public void Goal(bool home)', 'score = home ?', 'match.Goal(home: true);'))
  set(all, 'running', code('1 - 0'), 1)
  notified = n
  push('notify', 'result', 'ok', code('1 - 0'), on ? lineNos(src, 'ScoreChanged?.Invoke(this, score);', ...subs.map((s) => s.handler)) : lineNos(src, ...subs.map((s) => s.call)))
  set(all, 'ok', code('1 - 0'))
  if (on) {
    set([last.id], 'skipped', code('-='))
    push('leave', 'build', 'ok', code('ScoreChanged'), lineNos(src, 'match.ScoreChanged -= '))
    set(all.slice(0, -1), 'running', code('1 - 1'), 1)
    notified += n - 1
    push('goal2', 'result', 'ok', code('1 - 1'), lineNos(src, 'match.Goal(home: false);', 'ScoreChanged?.Invoke(this, score);'))
    set(all.slice(0, -1), 'ok', code('1 - 1'))
    push('add', 'deploy', 'ok', code('ScoreChanged'), lineNos(src, 'match.ScoreChanged += '))
    push('why', 'idea', 'ok', code('ScoreChanged'), lineNos(src, 'public event EventHandler<Score>? ScoreChanged;'))
    return steps
  }
  edits = 1
  push('leaveHard', 'problem', 'fail', code('new Match(...)'), lineNos(src, 'public class Match(', last.call))
  edits = 2
  push('addHard', 'problem', 'fail', code('new Match(...)'), lineNos(src, 'public class Match(', ...subs.map((s) => s.call)))
  push('whyHard', 'idea', 'fail', code('new Match(...)'), lineNos(src, 'public class Match('))
  return steps
}

export const observer: Lesson = {
  id: 'observer',
  minutes: 3,
  controls: [
    { id: 'subscribers', kind: 'slider', min: 2, max: 4, step: 1, unit: 'count' },
    { id: 'useEvents', kind: 'toggle' },
  ],
  defaults: { subscribers: 3, useEvents: true },
  story: observerStory,
  code: { lang: 'C#', source: observerCode },
}

/* ---------- 21: chain of responsibility ---------- */

const HANDLERS = [
  { id: 'signedIn', cls: 'SignedIn', test: 'request.User is null ?', check: 'if (request.User is null)', pass: 'passSigned' },
  { id: 'rateLimit', cls: 'RateLimit', test: 'request.RecentCalls > 100 ?', check: 'if (request.RecentCalls > 100)', pass: 'passRate' },
  { id: 'cacheH', cls: 'Cache', test: 'saved.TryGetValue(request.Path, out var body) ?', check: 'if (saved.TryGetValue(', pass: 'passCache' },
  { id: 'reportH', cls: 'Report', test: '=> new(200, $"Report for', check: 'return new(200, $"Report for', pass: '' },
]
const REQUESTS: Record<string, { stop: string; status: number; key: string }> = {
  guest: { stop: 'signedIn', status: 401, key: 'stopGuest' },
  flood: { stop: 'rateLimit', status: 429, key: 'stopFlood' },
  cached: { stop: 'cacheH', status: 200, key: 'hitCache' },
  fresh: { stop: 'reportH', status: 200, key: 'answer' },
}

const chainCode = (p: Params) => (p.useChain === true ? chainSrc : chainChecksSrc)

function chainStory(p: Params): Step[] {
  const on = p.useChain === true
  const req = REQUESTS[String(p.request)] ?? REQUESTS.fresh
  const src = chainCode(p)
  const ids = ['req', ...HANDLERS.map((h) => h.id)]
  const steps: Step[] = []
  const st: Record<string, Status> = {}
  const chips: Record<string, Chip | undefined> = Object.fromEntries(HANDLERS.map((h) => [h.id, code(on ? h.cls : 'ReportEndpoint')]))
  let visited = 0, status: number | null = null, copies = 0
  const ok = req.status < 400

  const push = (key: string, tag: Step['tag'], at: string, lines: number[]) =>
    steps.push({
      key, tag, lines,
      scene: route(ids, { ...st }, at, 'GET /report', { ...chips }),
      metrics: [
        m('handlers', visited, 'count', visited ? 'ok' : 'idle'),
        m('httpStatus', status, 'num', status === null ? 'idle' : ok ? 'ok' : 'fail'),
        m('copiedChecks', copies, 'count', copies ? 'fail' : 'ok'),
      ],
      params: { status: req.status },
    })
  const handlerLines = (h: (typeof HANDLERS)[number]) => (on ? inClass(src, `public class ${h.cls}`, h.test) : inClass(src, 'public class ReportEndpoint', h.check))

  st.req = 'ok'
  push('arrive', 'trigger', 'req', on ? lineNos(src, 'var first = new SignedIn();', 'first.Then(') : lineNos(src, 'public class ReportEndpoint'))
  for (const h of HANDLERS) {
    visited++
    if (h.id === req.stop) {
      st[h.id] = ok ? 'ok' : 'fail'
      status = req.status
      push(req.key, ok ? 'result' : 'problem', h.id, handlerLines(h))
      for (const later of HANDLERS.slice(HANDLERS.indexOf(h) + 1)) st[later.id] = 'skipped'
      break
    }
    st[h.id] = 'ok'
    push(h.pass, 'test', h.id, on ? [...handlerLines(h), ...lineNos(src, 'next?.Handle(request)')] : handlerLines(h))
  }
  push('reply', 'result', req.stop, on ? lineNos(src, 'public virtual Response Handle') : handlerLines(HANDLERS.find((h) => h.id === req.stop)!))
  if (on) {
    push('reuse', 'idea', req.stop, lineNos(src, 'public Handler Then(Handler handler)'))
    push('why', 'idea', req.stop, lineNos(src, 'public abstract class Handler', 'next?.Handle(request)'))
    return steps
  }
  copies = 2
  push('copyHard', 'problem', req.stop, inClass(src, 'public class ExportEndpoint', 'if (request.'))
  push('whyHard', 'idea', req.stop, inClass(src, 'public class ReportEndpoint', 'if (', 'return new(200, $"Report'))
  return steps
}

export const chainOfResponsibility: Lesson = {
  id: 'chain',
  minutes: 3,
  controls: [
    { id: 'request', kind: 'select', options: ['guest', 'flood', 'cached', 'fresh'] },
    { id: 'useChain', kind: 'toggle' },
  ],
  defaults: { request: 'fresh', useChain: true },
  story: chainStory,
  code: { lang: 'C#', source: chainCode },
}

/* ---------- 22: mediator ---------- */

const WIDGETS = ['country', 'shippingList', 'coupon', 'totalLabel']
/** Direct links between widgets when they call each other (no mediator). */
const LINKS: Record<string, number> = { country: 3, shippingList: 0, coupon: 1, totalLabel: 0 }
const CHANGES: Record<string, { sender: string; act: string; on: string[]; off: string[]; updates: Record<string, string> }> = {
  country: {
    sender: 'country', act: 'Pick("NO")', on: ['public void Pick(string country)'], off: ['public void Pick(string country)'],
    updates: { shippingList: '["Post"]', coupon: 'Enabled = false', totalLabel: '100' },
  },
  coupon: {
    sender: 'coupon', act: 'Enter("SAVE10")', on: ['public void Enter(string code)'], off: ['public void Enter(string code)'],
    updates: { totalLabel: '90' },
  },
}

const mediatorCode = (p: Params) => (p.useMediator === true ? mediatorSrc : mediatorDirectSrc)

function mediatorStory(p: Params): Step[] {
  const on = p.useMediator === true
  const ch = CHANGES[String(p.changed)] ?? CHANGES.country
  const src = mediatorCode(p)
  const steps: Step[] = []
  const links = on ? 0 : Object.values(LINKS).reduce((a, b) => a + b, 0)
  let updated = 0
  const parts: Record<string, { status: Status; chip?: Chip; traffic: number }> = Object.fromEntries(WIDGETS.map((id) => [id, { status: 'idle' as Status, traffic: 0 }]))
  const targets = Object.keys(ch.updates)

  const push = (key: string, tag: Step['tag'], hub: Status, hubChip: Chip | undefined, lines: number[]) =>
    steps.push({
      key, tag, lines,
      scene: fleet('form', hub, { chip: hubChip }, WIDGETS.map((id) => ({ id, ...parts[id] }))),
      metrics: [m('widgetLinks', links, 'count', links ? 'fail' : 'ok'), m('updated', updated, 'count', updated ? 'ok' : 'idle')],
      params: { act: ch.act, n: targets.length },
    })
  const linkChips = () => WIDGETS.forEach((id) => { parts[id] = { status: 'ok', traffic: 0, chip: chip('chips.links', { n: on ? 0 : LINKS[id] }) } })

  linkChips()
  push(on ? 'widgets' : 'widgetsHard', 'trigger', on ? 'idle' : 'skipped', code(on ? 'IFormMediator' : 'CheckoutForm'), on ? lineNos(src, 'public IFormMediator? Form', 'w.Form = this;') : lineNos(src, 'public class CouponBox(', 'public class CountryBox('))
  WIDGETS.forEach((id) => { parts[id] = { status: 'idle', traffic: 0 } })
  parts[ch.sender] = { status: 'running', chip: code(ch.act), traffic: on ? 1 : 0 }
  push('change', 'trigger', on ? 'idle' : 'skipped', undefined, on ? lineNos(src, ...ch.on, 'protected void Notify()') : lineNos(src, ...ch.off))
  if (on) {
    push('decide', 'build', 'running', code('Changed(sender)'), block(src, 'public void Changed(Widget sender)', 'total.Update('))
    parts[ch.sender] = { status: 'ok', chip: code(ch.act), traffic: 0 }
  }
  for (const id of targets) parts[id] = { status: 'running', chip: code(ch.updates[id]), traffic: on ? 1 : 0 }
  updated = targets.length
  push(on ? 'update' : 'updateDirect', 'result', on ? 'ok' : 'skipped', on ? code('Changed(sender)') : undefined, on
    ? lineNos(src, ...(ch.sender === 'country' ? ['shipping.ShowFor(country.Country);', 'coupon.Enabled = country.Country'] : []), 'total.Update(')
    : inClass(src, ch.sender === 'country' ? 'public class CountryBox(' : 'public class CouponBox(', 'shipping.ShowFor', 'coupon.Enabled = ', 'total.Update('))
  for (const id of targets) parts[id] = { status: 'ok', chip: code(ch.updates[id]), traffic: 0 }
  if (on) {
    push('reuse', 'idea', 'ok', code('IFormMediator'), lineNos(src, 'public class CountryBox : Widget'))
    push('why', 'idea', 'ok', code('IFormMediator'), lineNos(src, 'public interface IFormMediator'))
    return steps
  }
  linkChips()
  parts.country.status = 'fail'
  push('reuseHard', 'problem', 'skipped', code('CheckoutForm'), lineNos(src, 'public class CountryBox('))
  push('whyHard', 'idea', 'skipped', code('CheckoutForm'), lineNos(src, 'public class CountryBox(', 'public class CouponBox('))
  return steps
}

export const mediator: Lesson = {
  id: 'mediator',
  minutes: 3,
  controls: [
    { id: 'changed', kind: 'select', options: ['country', 'coupon'] },
    { id: 'useMediator', kind: 'toggle' },
  ],
  defaults: { changed: 'country', useMediator: true },
  story: mediatorStory,
  code: { lang: 'C#', source: mediatorCode },
}

/* ---------- 23: memento ---------- */

/** The hero when each save is taken. */
const SNAPS = [{ hp: 100, gold: 20 }, { hp: 80, gold: 45 }, { hp: 60, gold: 70 }]
export const LOOT_AFTER_SAVE = 30

const mementoCode = (p: Params) => (p.useMemento === true ? mementoSrc : mementoDirectSrc)

function mementoStory(p: Params): Step[] {
  const on = p.useMemento === true
  const saves = Math.max(1, Math.min(3, Number(p.saves) || 2))
  const src = mementoCode(p)
  const ids = ['save3', 'save2', 'save1', 'hero']
  const steps: Step[] = []
  const st: Record<string, Status> = {}
  const chips: Record<string, Chip | undefined> = {}
  let kept = 0, wrong: number | null = null
  const setters = on ? 0 : 3
  const hero = (hp: number, gold: number) => chip('chips.hero', { hp, gold })

  const push = (key: string, tag: Step['tag'], lines: number[], text?: string, params: Record<string, string | number> = {}) =>
    steps.push({
      key, tag, lines, text,
      scene: stack(ids, { ...st }, { ...chips }),
      metrics: [m('snapshots', kept, 'count', kept ? 'ok' : 'idle'), m('wrongFields', wrong, 'count', wrong === null ? 'idle' : wrong ? 'fail' : 'ok'), m('publicSetters', setters, 'count', setters ? 'fail' : 'ok')],
      params: { saves, loot: LOOT_AFTER_SAVE, ...params },
    })

  st.hero = 'running'
  chips.hero = hero(SNAPS[0].hp, SNAPS[0].gold)
  push('play', 'trigger', lineNos(src, 'hero.Walk(3, 1);', 'hero.Loot(20);'))
  for (let i = 0; i < saves; i++) {
    const s = SNAPS[i]
    for (let j = 0; j < i; j++) st[`save${j + 1}`] = 'ok'
    st[`save${i + 1}`] = 'running'
    chips[`save${i + 1}`] = on ? hero(s.hp, s.gold) : chip('chips.hp', { hp: s.hp })
    chips.hero = hero(s.hp, s.gold)
    st.hero = 'ok'
    kept++
    push(`save${i + 1}`, 'build', on ? lineNos(src, 'slots.Keep(hero.Save());', 'public ISave Save()') : lineNos(src, 'slots.Keep(hero);', 'public void Keep(Hero hero)'), on ? 'save' : 'saveDirect', { n: i + 1, hp: s.hp, gold: s.gold })
  }
  for (let j = 0; j < saves; j++) st[`save${j + 1}`] = 'ok'
  const last = SNAPS[saves - 1]
  chips.hero = hero(last.hp, last.gold + LOOT_AFTER_SAVE)
  push('loot', 'build', lineNos(src, 'public void Loot(int coins)'), undefined, { hp: last.hp, gold: last.gold + LOOT_AFTER_SAVE })
  st.hero = 'fail'
  chips.hero = hero(0, last.gold + LOOT_AFTER_SAVE)
  push('hit', 'problem', lineNos(src, 'hero.Hit(100);'))
  st[`save${saves}`] = 'running'
  if (on) {
    st.hero = 'ok'
    chips.hero = hero(last.hp, last.gold)
    wrong = 0
    push('restore', 'result', lineNos(src, 'hero.Restore(slots.Latest());', 'if (save is Snapshot s)'), undefined, { hp: last.hp, gold: last.gold })
    st[`save${saves}`] = 'ok'
    push('sealed', 'idea', lineNos(src, 'private sealed record Snapshot', 'public ISave Save()'))
    push('why', 'idea', lineNos(src, 'public interface ISave'))
    return steps
  }
  st.hero = 'fail'
  chips.hero = hero(last.hp, last.gold + LOOT_AFTER_SAVE)
  wrong = 1
  push('restoreBad', 'problem', block(src, 'public void Load(Hero hero)', '}'), undefined, { hp: last.hp, gold: last.gold + LOOT_AFTER_SAVE, was: last.gold })
  st[`save${saves}`] = 'ok'
  push('openHard', 'problem', lineNos(src, '{ get; set; }'))
  push('whyHard', 'idea', lineNos(src, 'public record SaveData('))
  return steps
}

export const memento: Lesson = {
  id: 'memento',
  minutes: 3,
  controls: [
    { id: 'saves', kind: 'slider', min: 1, max: 3, step: 1, unit: 'count' },
    { id: 'useMemento', kind: 'toggle' },
  ],
  defaults: { saves: 2, useMemento: true },
  story: mementoStory,
  code: { lang: 'C#', source: mementoCode },
}

/* ---------- 24: visitor ---------- */

const DOC: [string, string | null][] = [['docRoot', null], ['heading', 'docRoot'], ['para1', 'docRoot'], ['image', 'docRoot'], ['para2', 'docRoot']]
const NODE_INFO: Record<string, { cls: string; words: number; tag: string }> = {
  heading: { cls: 'Heading', words: 2, tag: '<h1>' },
  para1: { cls: 'Paragraph', words: 4, tag: '<p>' },
  image: { cls: 'Image', words: 0, tag: '<img>' },
  para2: { cls: 'Paragraph', words: 4, tag: '<p>' },
}
export const DOC_WORDS = Object.values(NODE_INFO).reduce((a, x) => a + x.words, 0)
const OPS: Record<string, { cls: string; entry: string; method: string; result: () => Chip; out: (id: string) => Chip }> = {
  words: { cls: 'WordCount', entry: 'public static int Words(Document doc)', method: 'Words()', result: () => chip('chips.words', { n: DOC_WORDS }), out: (id) => chip('chips.words', { n: NODE_INFO[id].words }) },
  html: { cls: 'HtmlExport', entry: 'public static string Html(Document doc)', method: 'ToHtml()', result: () => chip('chips.tags', { n: 4 }), out: (id) => code(NODE_INFO[id].tag) },
}

const visitorCode = (p: Params) => (p.useVisitor === true ? visitorSrc : visitorMethodsSrc)

function visitorStory(p: Params): Step[] {
  const on = p.useVisitor === true
  const opKey = OPS[String(p.operation)] ? String(p.operation) : 'words'
  const op = OPS[opKey]
  const src = visitorCode(p)
  const steps: Step[] = []
  const st: Record<string, Status> = {}
  const chips: Record<string, Chip | undefined> = {}
  let visited = 0, edits: number | null = null
  const kids = DOC.slice(1).map(([id]) => id)

  const push = (key: string, tag: Step['tag'], lines: number[]) =>
    steps.push({
      key, tag, lines,
      scene: tree(DOC, { ...st }, { ...chips }),
      metrics: [m('nodesVisited', visited, 'count', visited ? 'ok' : 'idle'), m('classesEdited', edits, 'count', edits === null ? 'idle' : edits ? 'fail' : 'ok')],
      params: { op: op.cls, method: op.method, words: DOC_WORDS },
    })
  const visitLine = (id: string) => (on ? inClass(src, `public class ${op.cls}`, `public void Visit(${NODE_INFO[id].cls} `) : inClass(src, `public class ${NODE_INFO[id].cls}(`, opKey === 'words' ? 'public override int Words()' : 'public override string ToHtml()'))

  push('tree', 'trigger', lineNos(src, 'public class Document('))
  if (!on) push('methods', 'build', lineNos(src, 'public abstract string ToHtml();', 'public abstract int Words();'))
  st.docRoot = 'running'
  chips.docRoot = code(on ? `new ${op.cls}()` : op.method)
  push(on ? 'start' : 'run', 'build', on ? block(src, op.entry, 'return ') : lineNos(src, op.entry))
  st.heading = 'running'
  chips.heading = op.out('heading')
  visited = 1
  if (on) push('first', 'build', [...inClass(src, 'public class Heading(', 'visitor.Visit(this)'), ...visitLine('heading')])
  st.heading = 'ok'
  for (const id of kids.slice(1)) { st[id] = 'ok'; chips[id] = op.out(id) }
  visited = kids.length
  push('rest', 'build', on ? [...lineNos(src, 'foreach (var node in nodes) node.Accept(visitor);'), ...kids.slice(1).flatMap(visitLine)] : kids.flatMap(visitLine))
  st.docRoot = 'ok'
  chips.docRoot = op.result()
  push(opKey === 'words' ? 'resultWords' : 'resultHtml', 'result', on ? lineNos(src, `return ${opKey === 'words' ? 'count.Words' : 'string.Concat(export.Html)'};`) : lineNos(src, opKey === 'words' ? 'public int Words() => nodes.Sum' : 'public string ToHtml() => string.Concat'))
  if (on) {
    edits = 0
    push('add', 'deploy', lineNos(src, 'public interface IVisitor', ': IVisitor'))
    push('why', 'idea', lineNos(src, 'public abstract void Accept(IVisitor visitor);'))
    return steps
  }
  edits = 5
  for (const id of ['docRoot', ...kids]) st[id] = 'fail'
  push('addHard', 'problem', lineNos(src, 'public abstract int Words();', 'public override int Words()', 'public int Words() =>'))
  push('whyHard', 'idea', lineNos(src, 'public abstract class Node'))
  return steps
}

export const visitor: Lesson = {
  id: 'visitor',
  minutes: 3,
  controls: [
    { id: 'operation', kind: 'select', options: ['words', 'html'] },
    { id: 'useVisitor', kind: 'toggle' },
  ],
  defaults: { operation: 'words', useVisitor: true },
  story: visitorStory,
  code: { lang: 'C#', source: visitorCode },
}

/* ---------- 25: interpreter ---------- */

export const CARTS: Record<string, { total: number; member: boolean; items: number }> = {
  member: { total: 150, member: true, items: 2 },
  guest: { total: 150, member: false, items: 2 },
  bulk: { total: 60, member: false, items: 8 },
}
/** "total > 100 and member or items > 5", as the parser builds it. */
const RULE: [string, string | null][] = [['iOr', null], ['iAnd', 'iOr'], ['iTotal', 'iAnd'], ['iMember', 'iAnd'], ['iItems', 'iOr']]
/** "total > 100 or member", the rule after marketing changes it. */
const RULE2: [string, string | null][] = [['iOr', null], ['iTotal', 'iOr'], ['iMember', 'iOr']]
const price = (total: number, match: boolean) => (match ? Math.round(total * 0.9 * 100) / 100 : total)
export function discount(cart: string, changed = false): boolean {
  const c = CARTS[cart]
  return changed ? c.total > 100 || c.member : (c.total > 100 && c.member) || c.items > 5
}

const interpreterCode = (p: Params) => (p.useInterpreter === true ? interpreterSrc : interpreterHardSrc)

function interpreterStory(p: Params): Step[] {
  const on = p.useInterpreter === true
  const key = CARTS[String(p.cart)] ? String(p.cart) : 'member'
  const c = CARTS[key]
  const src = interpreterCode(p)
  const steps: Step[] = []
  const st: Record<string, Status> = {}
  const chips: Record<string, Chip | undefined> = on
    ? { iOr: code('or'), iAnd: code('and'), iTotal: code('> 100'), iMember: code('member'), iItems: code('> 5') }
    : { iOr: code('||'), iAnd: code('&&'), iTotal: code('Total > 100'), iMember: code('Member'), iItems: code('Items > 5') }
  let pairs = RULE, checked = 0, paid: number | null = null, deploys = 0
  const v = { iTotal: c.total > 100, iMember: c.member, iItems: c.items > 5 }
  const andV = v.iTotal && v.iMember
  const match = discount(key)
  const bool = (b: boolean) => code(b ? 'true' : 'false')
  const mark = (id: string, b: boolean) => { st[id] = b ? 'ok' : 'fail'; chips[id] = bool(b) }

  const push = (key2: string, tag: Step['tag'], lines: number[], text?: string) =>
    steps.push({
      key: key2, tag, lines, text,
      scene: tree(pairs, { ...st }, { ...chips }),
      metrics: [m('conditions', checked, 'count', checked ? 'ok' : 'idle'), m('price', paid, 'num', paid === null ? 'idle' : 'ok'), m('deploys', deploys, 'count', deploys ? 'fail' : 'ok')],
      params: { total: c.total, items: c.items, price: price(c.total, match), newPrice: price(c.total, discount(key, true)), cart: `t:lessons.interpreter.controls.cart.options.${key}` },
    })
  const matchLine = (rec: string) => inClass(src, `public record ${rec}`, 'public bool Matches')

  push(on ? 'rule' : 'hardRule', 'trigger', on ? lineNos(src, 'public static string Rule') : lineNos(src, '(cart.Total > 100 && cart.Member) || cart.Items > 5'))
  if (on) {
    for (const [id] of RULE) st[id] = 'running'
    push('parse', 'build', block(src, 'public static IRule Parse(string text)', 'return text == "member"'))
    for (const [id] of RULE) st[id] = 'idle'
  }
  mark('iTotal', v.iTotal); mark('iMember', v.iMember); mark('iItems', v.iItems)
  checked = 3
  push('leaves', 'test', on ? [...matchLine('TotalOver('), ...matchLine('IsMember'), ...matchLine('ItemsOver(')] : lineNos(src, 'cart.Total > 100'))
  mark('iAnd', andV); mark('iOr', match)
  checked = 5
  push('combine', 'build', on ? [...matchLine('And('), ...matchLine('Or(')] : lineNos(src, 'cart.Total > 100'))
  paid = price(c.total, match)
  push('price', 'result', lineNos(src, '? cart.Total * 0.9m : cart.Total'), match ? 'priceOff' : 'priceFull')
  if (on) {
    pairs = RULE2
    const m2 = discount(key, true)
    st.iAnd = 'idle'; st.iItems = 'idle'
    chips.iOr = code('or')
    mark('iOr', m2)
    paid = price(c.total, m2)
    push('change', 'deploy', lineNos(src, 'public static string Rule'))
    push('why', 'idea', lineNos(src, 'public interface IRule'))
    return steps
  }
  deploys = 1
  for (const [id] of RULE) st[id] = 'fail'
  push('changeHard', 'problem', lineNos(src, '(cart.Total > 100 && cart.Member) || cart.Items > 5'))
  push('whyHard', 'idea', lineNos(src, 'public static decimal Price(Cart cart)'))
  return steps
}

export const interpreter: Lesson = {
  id: 'interpreter',
  minutes: 3,
  controls: [
    { id: 'cart', kind: 'select', options: ['member', 'guest', 'bulk'] },
    { id: 'useInterpreter', kind: 'toggle' },
  ],
  defaults: { cart: 'member', useInterpreter: true },
  story: interpreterStory,
  code: { lang: 'C#', source: interpreterCode },
}
