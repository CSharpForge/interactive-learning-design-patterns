import type { FleetServer, Lesson, Params, SeqMessage, Status, Step } from '../story/types'
import { actor, block, chip, code, fleet, lineNos, m, rename, route, sequence } from './helpers'
import factoryMethodSrc from './code/factory-method.cs?raw'
import kitSrc from './code/abstract-factory.cs?raw'
import noKitSrc from './code/abstract-factory-new.cs?raw'
import builderSrc from './code/builder.cs?raw'
import shallowSrc from './code/prototype-shallow.cs?raw'
import deepSrc from './code/prototype-deep.cs?raw'
import naiveSrc from './code/singleton-naive.cs?raw'
import lazySrc from './code/singleton-lazy.cs?raw'

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/* ---------- 3: factory method ---------- */

const FORMATS = ['pdf', 'csv', 'json']
const factoryMethodCode = (p: Params) => rename(factoryMethodSrc, { Pdf: cap(String(p.format)), '[pdf]': `[${p.format}]` })

function factoryMethodStory(p: Params): Step[] {
  const format = String(p.format)
  const Name = cap(format)
  const src = factoryMethodCode(p)
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let rows = 0
  let added: number | null = null

  const push = (key: string, tag: Step['tag'], st: [Status, Status, Status], writerMade: boolean, lines: number[]) =>
    steps.push({
      key, tag, lines,
      scene: sequence([actor('app', st[0], chip('chips.wants', { s: format.toUpperCase() })), actor('exporter', st[1], code(`${Name}Exporter`)), actor('writer', st[2], writerMade ? code(`${Name}Writer`) : chip('chips.notYet'))], sent, 4),
      metrics: [m('rowsWritten', rows, 'count', rows ? 'ok' : 'idle'), m('newClasses', added, 'count', added === null ? 'idle' : 'ok'), m('existingEdits', added === null ? null : 0, 'count', added === null ? 'idle' : 'ok')],
      params: { format: format.toUpperCase(), ext: format, Name, rows: 3 },
    })

  push('ask', 'trigger', ['running', 'idle', 'idle'], false, lineNos(src, 'public void Export('))
  sent.push({ from: 0, to: 1, label: 'Export()', kind: 'ok' })
  push('export', 'build', ['running', 'running', 'idle'], false, lineNos(src, 'public void Export('))
  sent.push({ from: 1, to: 2, label: 'CreateWriter()', kind: 'ok' })
  push('create', 'build', ['running', 'running', 'running'], true, lineNos(src, 'var writer = CreateWriter()', 'override IWriter CreateWriter'))
  sent.push({ from: 1, to: 2, label: 'Write(row) ×3', kind: 'ok' })
  rows = 3
  push('write', 'build', ['running', 'ok', 'running'], true, lineNos(src, 'foreach (var row', 'Console.WriteLine'))
  sent.push({ from: 2, to: 0, label: `report.${format}`, kind: 'ok' })
  push('done', 'result', ['ok', 'ok', 'ok'], true, lineNos(src, 'Console.WriteLine'))
  added = 2
  push('add', 'deploy', ['ok', 'ok', 'ok'], true, [...block(src, `public class ${Name}Writer`, '}'), ...block(src, `public class ${Name}Exporter`, '}')])
  push('why', 'idea', ['ok', 'ok', 'ok'], true, lineNos(src, 'protected abstract IWriter CreateWriter'))
  return steps
}

export const factoryMethod: Lesson = {
  id: 'factory-method',
  minutes: 3,
  controls: [{ id: 'format', kind: 'select', options: FORMATS }],
  defaults: { format: 'pdf' },
  story: factoryMethodStory,
  code: { lang: 'C#', source: factoryMethodCode },
}

/* ---------- 4: abstract factory ---------- */

const KITS: Record<string, { Kit: string; ground: string; tree: string; enemy: string; stray: string }> = {
  snow: { Kit: 'Snow', ground: 'Ice', tree: 'Pine', enemy: 'Yeti', stray: 'Scorpion' },
  desert: { Kit: 'Desert', ground: 'Sand', tree: 'Palm', enemy: 'Scorpion', stray: 'Yeti' },
}
const abstractFactoryCode = (p: Params) => {
  const k = KITS[String(p.kit)]
  return p.useKit === false
    ? rename(noKitSrc, { Ice: k.ground, Pine: k.tree, Scorpion: k.stray })
    : rename(kitSrc, { SnowKit: `${k.Kit}Kit`, Ice: k.ground, Pine: k.tree, Yeti: k.enemy })
}

function abstractFactoryStory(p: Params): Step[] {
  const kitId = String(p.kit)
  const otherId = kitId === 'snow' ? 'desert' : 'snow'
  const k = KITS[kitId], o = KITS[otherId]
  const useKit = p.useKit !== false
  const src = abstractFactoryCode(p)
  const steps: Step[] = []
  let made = 0, wrong = 0
  let edits: number | null = null

  const part = (id: string, name: string, status: Status, mismatch = false): Partial<FleetServer> & { id: string } =>
    ({ id, chip: code(name), status: mismatch ? 'fail' : status, traffic: status === 'idle' ? 0 : 1 })
  const push = (key: string, tag: Step['tag'], hub: Status, parts: (Partial<FleetServer> & { id: string })[], lines: number[], kitName = k.Kit) =>
    steps.push({
      key, tag, lines,
      scene: fleet(useKit ? 'kit' : 'level', hub, { chip: useKit ? code(`${kitName}Kit`) : chip('chips.newEverywhere') }, parts),
      metrics: [m('partsMade', made, 'count', made ? 'ok' : 'idle'), m('mismatched', wrong, 'count', wrong ? 'fail' : 'ok'), m('editsToSwitch', edits, 'count', edits === null ? 'idle' : edits > 1 ? 'fail' : 'ok')],
      params: { kit: `t:lessons.abstract-factory.controls.kit.options.${kitId}`, other: `t:lessons.abstract-factory.controls.kit.options.${otherId}`, ground: k.ground, tree: k.tree, enemy: k.enemy, stray: k.stray, Kit: k.Kit },
    })
  const empty = [{ id: 'ground' }, { id: 'tree' }, { id: 'enemy' }]

  if (useKit) {
    push('level', 'trigger', 'running', empty, lineNos(src, 'public class Level('))
    push('pick', 'build', 'ok', empty, block(src, 'public interface ILevelKit', '}'))
    made = 1
    push('ground', 'build', 'ok', [part('ground', k.ground, 'ok'), { id: 'tree' }, { id: 'enemy' }], lineNos(src, 'CreateGround() => new', 'kit.CreateGround()'))
    made = 2
    push('tree', 'build', 'ok', [part('ground', k.ground, 'ok'), part('tree', k.tree, 'ok'), { id: 'enemy' }], lineNos(src, 'CreateTree() => new', 'kit.CreateTree()'))
    made = 3
    const full = [part('ground', k.ground, 'ok'), part('tree', k.tree, 'ok'), part('enemy', k.enemy, 'ok')]
    push('enemy', 'result', 'ok', full, lineNos(src, 'CreateEnemy() => new', 'kit.CreateEnemy()'))
    edits = 1
    push('swap', 'deploy', 'ok', [part('ground', o.ground, 'ok'), part('tree', o.tree, 'ok'), part('enemy', o.enemy, 'ok')], lineNos(src, `public class ${k.Kit}Kit`), o.Kit)
    push('why', 'idea', 'ok', full, lineNos(src, 'IGround CreateGround();', 'ITree CreateTree();', 'IEnemy CreateEnemy();'))
    return steps
  }

  push('level', 'trigger', 'running', empty, lineNos(src, 'public class Level'))
  push('noKit', 'build', 'running', empty, lineNos(src, '= new '))
  made = 1
  push('groundNew', 'build', 'running', [part('ground', k.ground, 'ok'), { id: 'tree' }, { id: 'enemy' }], lineNos(src, 'Ground { get; } = new'))
  made = 2
  push('treeNew', 'build', 'running', [part('ground', k.ground, 'ok'), part('tree', k.tree, 'ok'), { id: 'enemy' }], lineNos(src, 'Tree { get; } = new'))
  made = 3
  wrong = 1
  const broken = [part('ground', k.ground, 'ok'), part('tree', k.tree, 'ok'), part('enemy', k.stray, 'ok', true)]
  push('mismatch', 'problem', 'fail', broken, lineNos(src, 'Enemy { get; } = new'))
  edits = 3
  push('swapHard', 'problem', 'fail', broken, lineNos(src, '= new '))
  push('whyNew', 'idea', 'fail', broken, lineNos(src, '= new '))
  return steps
}

export const abstractFactory: Lesson = {
  id: 'abstract-factory',
  minutes: 3,
  controls: [
    { id: 'kit', kind: 'select', options: ['snow', 'desert'] },
    { id: 'useKit', kind: 'toggle' },
  ],
  defaults: { kit: 'snow', useKit: true },
  story: abstractFactoryStory,
  code: { lang: 'C#', source: abstractFactoryCode },
}

/* ---------- 5: builder ---------- */

const CHAIN = 'new ReportBuilder().Title("March").Table().Chart().Build();'
const builderCode = (p: Params) => {
  const chain = ['new ReportBuilder()', p.title !== false ? '.Title("March")' : '', '.Table()', p.chart !== false ? '.Chart()' : '', p.summary === true ? '.Summary()' : '', '.Build();'].join('')
  return builderSrc.replace(CHAIN, chain)
}

function builderStory(p: Params): Step[] {
  const hasTitle = p.title !== false, hasChart = p.chart !== false, hasSummary = p.summary === true
  const src = builderCode(p)
  const ids = ['builder', 'title', 'table', 'chart', 'summary', 'report']
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  const chainLine = lineNos(src, 'new ReportBuilder()')
  let parts = 0, reports = 0, skipped = 0

  const push = (key: string, tag: Step['tag'], at: string, packet: string, lines: number[]) =>
    steps.push({
      key, tag, lines,
      scene: route(ids, st, at, packet, { builder: chip('chips.parts', { n: parts }) }),
      metrics: [m('parts', parts, 'count', parts ? 'ok' : 'idle'), m('reports', reports, 'count', reports ? 'ok' : 'idle'), m('ctorNulls', skipped, 'count', 'ok')],
      params: { parts, skipped },
    })
  const add = (id: string, on: boolean, method: string) => {
    if (on) {
      parts++
      st[id] = 'ok'
      push(id, 'build', id, `.${method}()`, [...lineNos(src, `public ReportBuilder ${method}(`), ...chainLine])
    } else {
      skipped++
      st[id] = 'skipped'
      push(`no${cap(id)}`, 'build', id, '—', chainLine)
    }
  }

  st.builder = 'running'
  push('begin', 'trigger', 'builder', 'new()', lineNos(src, 'public class ReportBuilder', 'private string? title', 'List<string> sections'))
  st.builder = 'ok'
  add('title', hasTitle, 'Title')
  add('table', true, 'Table')
  add('chart', hasChart, 'Chart')
  add('summary', hasSummary, 'Summary')
  if (hasTitle) {
    reports = 1
    st.report = 'ok'
    push('build', 'result', 'report', '.Build()', block(src, 'public Report Build()', 'new Report(title'))
  } else {
    st.report = 'fail'
    push('refuse', 'problem', 'report', '.Build()', lineNos(src, 'title is null', 'throw new InvalidOperationException'))
  }
  push('why', 'idea', 'report', hasTitle ? '.Build()' : '—', chainLine)
  return steps
}

export const builder: Lesson = {
  id: 'builder',
  minutes: 3,
  controls: [
    { id: 'title', kind: 'toggle' },
    { id: 'chart', kind: 'toggle' },
    { id: 'summary', kind: 'toggle' },
  ],
  defaults: { title: true, chart: true, summary: false },
  story: builderStory,
  code: { lang: 'C#', source: builderCode },
}

/* ---------- 6: prototype ---------- */

const prototypeCode = (p: Params) => (p.copy === 'deep' ? deepSrc : shallowSrc)

function prototypeStory(p: Params): Step[] {
  const deep = p.copy === 'deep'
  const src = prototypeCode(p)
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let clones = 0, protoBuffs = 0, cloneBuffs = 0

  const push = (key: string, tag: Step['tag'], st: [Status, Status, Status], lines: number[], cloneChip = chip('chips.buffs', { n: cloneBuffs })) =>
    steps.push({
      key, tag, lines,
      scene: sequence([actor('spawner', st[0]), actor('proto', st[1], chip('chips.buffs', { n: protoBuffs })), actor('clone', st[2], cloneChip)], sent, 5),
      metrics: [m('fullSetups', 1, 'count', 'ok'), m('clones', clones, 'count', clones ? 'ok' : 'idle'), m('protoBuffs', protoBuffs, 'count', protoBuffs ? 'fail' : 'ok')],
      params: { more: 10 },
    })

  push('setup', 'trigger', ['idle', 'running', 'idle'], lineNos(src, 'public class Goblin', 'Health', 'List<string> Buffs'), chip('chips.notYet'))
  sent.push({ from: 0, to: 1, label: 'Clone()', kind: 'ok' })
  push('clone', 'build', ['running', 'running', 'idle'], lineNos(src, 'var goblin = prototype.Clone()'), chip('chips.notYet'))
  sent.push({ from: 1, to: 2, label: deep ? 'copy + list' : 'copy', kind: 'ok' })
  clones = 1
  push(deep ? 'copyDeep' : 'copyShallow', 'build', ['running', 'ok', 'ok'], deep ? block(src, 'public Goblin Clone()', 'return copy') : lineNos(src, 'MemberwiseClone'), chip(deep ? 'chips.ownList' : 'chips.sharesList'))
  sent.push({ from: 0, to: 2, label: 'Add("burning")', kind: 'ok' })
  cloneBuffs = 1
  if (!deep) protoBuffs = 1
  push('buff', 'test', ['running', 'ok', 'running'], lineNos(src, 'goblin.Buffs.Add'))
  if (deep) push('safe', 'result', ['ok', 'ok', 'ok'], lineNos(src, 'Buffs = [..'))
  else push('leak', 'problem', ['ok', 'fail', 'ok'], lineNos(src, 'MemberwiseClone', 'List<string> Buffs'))
  sent.push({ from: 0, to: 1, label: 'Clone() ×10', kind: deep ? 'ok' : 'warn' })
  clones = 11
  if (deep) push('manyDeep', 'result', ['ok', 'ok', 'ok'], lineNos(src, 'var goblin = prototype.Clone()'))
  else push('manyShallow', 'problem', ['ok', 'fail', 'fail'], lineNos(src, 'var goblin = prototype.Clone()'))
  push(deep ? 'whyDeep' : 'whyShallow', 'idea', ['ok', deep ? 'ok' : 'fail', 'ok'], deep ? lineNos(src, 'Buffs = [..') : lineNos(src, 'MemberwiseClone'))
  return steps
}

export const prototype: Lesson = {
  id: 'prototype',
  minutes: 3,
  controls: [{ id: 'copy', kind: 'select', options: ['shallow', 'deep'] }],
  defaults: { copy: 'shallow' },
  story: prototypeStory,
  code: { lang: 'C#', source: prototypeCode },
}

/* ---------- 7: singleton ---------- */

const singletonCode = (p: Params) => (p.threadSafe === true ? lazySrc : naiveSrc)

function singletonStory(p: Params): Step[] {
  const safe = p.threadSafe === true
  const src = singletonCode(p)
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let instances = 0, callers = 0

  const push = (key: string, tag: Step['tag'], st: [Status, Status, Status], lines: number[], seesA = '—', seesB = '—') =>
    steps.push({
      key, tag, lines,
      scene: sequence([actor('threadA', st[0], chip('chips.sees', { theme: seesA })), actor('settings', st[1], chip('chips.instances', { n: instances })), actor('threadB', st[2], chip('chips.sees', { theme: seesB }))], sent, 6),
      metrics: [m('instances', instances, 'count', instances > 1 ? 'fail' : instances ? 'ok' : 'idle'), m('callers', callers, 'count', callers ? 'ok' : 'idle')],
    })
  const asks = lineNos(src, safe ? 'instance.Value' : 'if (instance is null)')

  push('one', 'trigger', ['idle', 'idle', 'idle'], lineNos(src, 'private Settings() { }', 'public static Settings Instance'))
  sent.push({ from: 0, to: 1, label: 'Instance', kind: 'ok' })
  callers = 1
  push('askA', 'build', ['running', 'running', 'idle'], asks)
  sent.push({ from: 2, to: 1, label: 'Instance', kind: 'ok' })
  callers = 2
  if (!safe) {
    push('askB', 'build', ['running', 'running', 'running'], asks)
    sent.push({ from: 1, to: 0, label: 'new #1', kind: 'warn' }, { from: 1, to: 2, label: 'new #2', kind: 'warn' })
    instances = 2
    push('two', 'problem', ['ok', 'fail', 'ok'], lineNos(src, 'instance = new Settings()'), 'light', 'light')
    sent.push({ from: 0, to: 1, label: 'Theme = dark', kind: 'ok' })
    push('split', 'problem', ['ok', 'fail', 'fail'], lineNos(src, 'public string Theme'), 'dark', 'light')
    push('fix', 'idea', ['ok', 'fail', 'fail'], lineNos(src, 'if (instance is null)', 'instance = new Settings()'), 'dark', 'light')
    push('cost', 'idea', ['ok', 'fail', 'fail'], lineNos(src, 'public static Settings Instance'), 'dark', 'light')
    return steps
  }
  push('waitB', 'build', ['running', 'running', 'running'], lineNos(src, 'new(() => new Settings())'))
  sent.push({ from: 1, to: 0, label: 'Settings #1', kind: 'ok' }, { from: 1, to: 2, label: 'Settings #1', kind: 'ok' })
  instances = 1
  push('same', 'result', ['ok', 'ok', 'ok'], lineNos(src, 'Lazy<Settings> instance'), 'light', 'light')
  sent.push({ from: 0, to: 1, label: 'Theme = dark', kind: 'ok' })
  push('shared', 'result', ['ok', 'ok', 'ok'], lineNos(src, 'public string Theme'), 'dark', 'dark')
  push('cost', 'idea', ['ok', 'ok', 'ok'], lineNos(src, 'public static Settings Instance'), 'dark', 'dark')
  return steps
}

export const singleton: Lesson = {
  id: 'singleton',
  minutes: 3,
  controls: [{ id: 'threadSafe', kind: 'toggle' }],
  defaults: { threadSafe: false },
  story: singletonStory,
  code: { lang: 'C#', source: singletonCode },
}
