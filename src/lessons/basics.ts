import type { FleetServer, Lesson, Params, Status, Step } from '../story/types'
import { chip, code, fleet, lineNos, m, rename } from './helpers'
import interfaceSrc from './code/interface.cs?raw'
import directSrc from './code/interface-direct.cs?raw'
import inheritSrc from './code/composition-inherit.cs?raw'
import composeSrc from './code/composition-compose.cs?raw'

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/* ---------- 1: program to an interface ---------- */

const NOTIFIERS = ['email', 'sms', 'push']
const interfaceCode = (p: Params) => {
  const name = cap(String(p.notifier))
  return rename(p.useInterface === false ? directSrc : interfaceSrc, { Email: name })
}

function interfaceStory(p: Params): Step[] {
  const pick = String(p.notifier)
  const other = NOTIFIERS[(NOTIFIERS.indexOf(pick) + 1) % NOTIFIERS.length]
  const Name = cap(pick)
  const viaInterface = p.useInterface !== false
  const src = interfaceCode(p)
  const steps: Step[] = []
  const opt = (id: string) => `t:lessons.interface.controls.notifier.options.${id}`
  let impls = 0, edits = 0, testSends = 0

  const push = (key: string, tag: Step['tag'], hub: Status, hubChip: string, parts: (Partial<FleetServer> & { id: string })[], lines: number[]) =>
    steps.push({
      key, tag, lines,
      scene: fleet('checkout', hub, { chip: chip('chips.knows', { name: hubChip }) }, parts),
      metrics: [m('implementations', impls, 'count', impls ? 'ok' : 'idle'), m('checkoutEdits', edits, 'count', edits ? 'fail' : 'ok'), m('testSends', testSends, 'count', testSends ? 'fail' : 'ok')],
      params: { name: opt(pick), other: opt(other) },
    })

  const place = lineNos(src, 'public void Place', 'Send(customer')
  if (viaInterface) {
    const parts = (on: string | null, status: Status = 'idle') =>
      NOTIFIERS.map((id) => ({ id, chip: code(`${cap(id)}Notifier`), status: id === on ? status : 'idle', traffic: id === on ? 1 : 0 }))
    push('need', 'trigger', 'running', 'Checkout', NOTIFIERS.map((id) => ({ id })), place)
    impls = 3
    push('contract', 'idea', 'ok', 'INotifier', parts(null), lineNos(src, 'interface INotifier', 'void Send(string to, string text);'))
    push('plug', 'build', 'ok', 'INotifier', parts(pick, 'running'), [...lineNos(src, `class ${Name}Notifier`), ...lineNos(src, 'new Checkout(new')])
    push('call', 'build', 'ok', 'INotifier', parts(pick, 'ok'), lineNos(src, 'notifier.Send(customer', 'Console.WriteLine'))
    push('swap', 'deploy', 'ok', 'INotifier', parts(other, 'ok'), lineNos(src, 'new Checkout(new'))
    impls = 4
    push('test', 'test', 'ok', 'INotifier', [...parts(null), { id: 'fake', chip: code('FakeNotifier'), status: 'ok', traffic: 1 }], lineNos(src, 'public class Checkout(INotifier'))
    push('why', 'idea', 'ok', 'INotifier', parts(pick, 'ok'), lineNos(src, 'void Send(string to, string text);', 'public class Checkout(INotifier'))
    return steps
  }

  const field = lineNos(src, 'private readonly')
  const wired = (status: Status, traffic = 1) =>
    NOTIFIERS.map((id) => (id === pick ? { id, chip: code(`${Name}Sender`), status, traffic } : { id, chip: chip('chips.cannotUse'), status: 'skipped' as Status }))
  push('need', 'trigger', 'running', 'Checkout', NOTIFIERS.map((id) => ({ id })), place)
  impls = 1
  push('hardwired', 'build', 'ok', `${Name}Sender`, wired('running', 0), field)
  push('callDirect', 'build', 'ok', `${Name}Sender`, wired('ok'), lineNos(src, 'sender.Send(customer', 'Console.WriteLine'))
  edits = 1
  push('swapHard', 'problem', 'fail', `${Name}Sender`, wired('ok'), field)
  testSends = 1
  push('testHard', 'problem', 'fail', `${Name}Sender`, wired('fail'), [...field, ...lineNos(src, 'Console.WriteLine')])
  push('whyHard', 'idea', 'ok', `${Name}Sender`, wired('ok'), field)
  return steps
}

export const programToInterface: Lesson = {
  id: 'interface',
  minutes: 3,
  controls: [
    { id: 'notifier', kind: 'select', options: NOTIFIERS },
    { id: 'useInterface', kind: 'toggle' },
  ],
  defaults: { notifier: 'email', useInterface: true },
  story: interfaceStory,
  code: { lang: 'C#', source: interfaceCode },
}

/* ---------- 2: prefer composition over inheritance ---------- */

const FEATURES = ['camera', 'gps', 'speaker', 'light']

/** Subclasses for every mix of the first k features (2^k lines), or a part class for each of the first k features. */
const compositionCode = (p: Params) => {
  const k = Number(p.features)
  if (p.approach === 'compose') {
    const drop = FEATURES.slice(k).map((f) => `public record ${cap(f)}(`)
    return composeSrc.split('\n').filter((l) => !drop.some((d) => l.startsWith(d))).join('\n')
  }
  return inheritSrc.split('\n').slice(0, 2 ** k).join('\n') + '\n'
}

function compositionStory(p: Params): Step[] {
  const k = Number(p.features)
  const compose = p.approach === 'compose'
  const src = compositionCode(p)
  const classesAt = (j: number) => (compose ? 2 + j : 2 ** j)
  const other = (j: number) => (compose ? 2 ** j : 2 + j)
  const steps: Step[] = []
  const feature = (f: string) => `t:nodes.${f}`

  const push = (key: string, tag: Step['tag'], j: number, parts: (Partial<FleetServer> & { id: string })[], lines: number[], text?: string, hubStatus: Status = 'ok') => {
    const classes = classesAt(j)
    steps.push({
      key, tag, text, lines,
      scene: fleet('drone', hubStatus, { note: chip('chips.classes', { n: classes }) }, parts),
      metrics: [m('features', j, 'count', j ? 'ok' : 'idle'), m('classes', classes, 'count', !compose && classes >= 8 ? 'fail' : 'ok')],
      params: { classes, other: other(j), features: j, feature: feature(FEATURES[Math.max(0, j - 1)]), first: feature(FEATURES[0]) },
    })
  }
  const parts = (j: number) =>
    FEATURES.slice(0, j).map((id) => ({ id, status: 'ok' as Status, traffic: compose ? 1 : 0, chip: chip(compose ? 'chips.pluggedIn' : 'chips.bakedIn') }))

  push('start', 'trigger', 0, [], compose ? lineNos(src, 'public class Drone', 'List<IPart> parts') : lineNos(src, 'public class Drone {'), undefined, 'running')
  for (let j = 1; j <= k; j++) {
    const lines = compose ? lineNos(src, `public record ${cap(FEATURES[j - 1])}(`) : Array.from({ length: 2 ** (j - 1) }, (_, i) => 2 ** (j - 1) + i + 1)
    push(`add${j}`, 'build', j, parts(j), lines, compose ? 'addCompose' : 'addInherit')
  }
  push('tally', compose ? 'result' : k >= 3 ? 'problem' : 'result', k, parts(k), compose ? lineNos(src, 'public record ') : Array.from({ length: 2 ** k }, (_, i) => i + 1), compose ? 'tallyCompose' : 'tallyInherit')
  const swapped = parts(k).map((part) =>
    part.id !== 'camera' ? part : compose ? { ...part, labelKey: 'nodes.thermal', chip: chip('chips.swapped'), status: 'running' as Status } : { ...part, chip: chip('chips.fixedAtBuild'), status: 'fail' as Status },
  )
  if (compose) push('swap', 'result', k, swapped, lineNos(src, 'public void Swap', 'IndexOf(old)'), 'swapCompose')
  else push('swap', 'problem', k, swapped, lineNos(src, 'class CameraDrone'), 'swapInherit', 'fail')
  push('why', 'idea', k, parts(k), compose ? lineNos(src, 'List<IPart> parts', 'public Drone Add') : [], compose ? 'whyCompose' : 'whyInherit')
  return steps
}

export const composition: Lesson = {
  id: 'composition',
  minutes: 3,
  controls: [
    { id: 'approach', kind: 'select', options: ['inherit', 'compose'] },
    { id: 'features', kind: 'slider', min: 2, max: 4, step: 1, unit: 'count' },
  ],
  defaults: { approach: 'inherit', features: 3 },
  story: compositionStory,
  code: { lang: 'C#', source: compositionCode },
}
