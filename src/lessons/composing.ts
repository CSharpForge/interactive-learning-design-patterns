import type { Chip, FleetServer, Lesson, Params, SeqActor, SeqMessage, Status, Step } from '../story/types'
import { actor, block, chip, code, dropLines, fleet, lineNos, m, sequence, stack, tree } from './helpers'
import adapterSrc from './code/adapter.cs?raw'
import adapterDirectSrc from './code/adapter-direct.cs?raw'
import bridgeSrc from './code/bridge.cs?raw'
import bridgeDirectSrc from './code/bridge-direct.cs?raw'
import compositeSrc from './code/composite.cs?raw'
import typecheckSrc from './code/composite-typecheck.cs?raw'
import gzipCryptoSrc from './code/decorator-gzip-crypto.cs?raw'
import cryptoGzipSrc from './code/decorator-crypto-gzip.cs?raw'
import gzipSrc from './code/decorator-gzip.cs?raw'
import cryptoSrc from './code/decorator-crypto.cs?raw'
import facadeSrc from './code/facade.cs?raw'
import facadeDirectSrc from './code/facade-direct.cs?raw'
import flyweightSrc from './code/flyweight.cs?raw'
import flyweightCopySrc from './code/flyweight-copy.cs?raw'
import proxyCacheSrc from './code/proxy-cache.cs?raw'
import proxyAccessSrc from './code/proxy-access.cs?raw'
import proxyLazySrc from './code/proxy-lazy.cs?raw'

/* ---------- 8: adapter ---------- */

const adapterCode = (p: Params) => (p.useAdapter === true ? adapterSrc : adapterDirectSrc)

function adapterStory(p: Params): Step[] {
  const on = p.useAdapter === true
  const src = adapterCode(p)
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let edits = 0, added = 0

  const push = (key: string, tag: Step['tag'], st: Status[], lines: number[], chips: (Chip | undefined)[] = []) => {
    const ids = on ? ['checkout', 'adapter', 'legacy'] : ['checkout', 'legacy']
    const actors: SeqActor[] = ids.map((id, i) => actor(id, st[i], chips[i]))
    steps.push({
      key, tag, lines,
      scene: sequence(actors, sent, 3),
      metrics: [m('checkoutEdits', edits, 'count', edits ? 'fail' : 'ok'), m('newClasses', added, 'count', added ? 'ok' : 'idle')],
    })
  }
  const wants = code('Charge()')
  const has = code('MakePayment()')

  if (on) {
    push('need', 'trigger', ['running', 'idle', 'idle'], lineNos(src, 'void Charge(decimal amount);', 'public void Pay('), [wants])
    push('mismatch', 'problem', ['ok', 'idle', 'fail'], lineNos(src, 'public void MakePayment('), [wants, undefined, has])
    added = 1
    push('wrap', 'build', ['ok', 'running', 'idle'], block(src, 'public class LegacyPayAdapter', '}'), [wants, code('IPayments'), has])
    sent.push({ from: 0, to: 1, label: 'Charge(19.99)', kind: 'ok' })
    push('call', 'build', ['running', 'running', 'idle'], lineNos(src, 'public void Pay('), [wants, code('IPayments'), has])
    sent.push({ from: 1, to: 2, label: 'MakePayment(1999, "EUR")', kind: 'ok' })
    push('translate', 'build', ['running', 'running', 'running'], lineNos(src, 'legacy.MakePayment('), [wants, code('IPayments'), has])
    push('paid', 'result', ['ok', 'ok', 'ok'], lineNos(src, 'new Checkout(new LegacyPayAdapter'), [wants, code('IPayments'), has])
    push('why', 'idea', ['ok', 'ok', 'ok'], lineNos(src, 'public class LegacyPayAdapter'), [wants, code('IPayments'), has])
    return steps
  }
  push('need', 'trigger', ['running', 'idle'], lineNos(src, 'public void Pay('), [wants])
  push('mismatch', 'problem', ['ok', 'fail'], lineNos(src, 'public void MakePayment('), [wants, has])
  edits = 3
  push('rewrite', 'problem', ['fail', 'idle'], lineNos(src, 'legacy.MakePayment('), [code('× 100, "EUR"'), has])
  sent.push({ from: 0, to: 1, label: 'MakePayment(1999, "EUR")', kind: 'ok' })
  push('callDirect', 'build', ['running', 'running'], lineNos(src, 'public void Pay(', 'legacy.MakePayment((int)Math.Round(total'), [code('× 100, "EUR"'), has])
  edits = 6
  push('again', 'problem', ['fail', 'ok'], lineNos(src, 'legacy.MakePayment('), [code('× 100, "EUR"'), has])
  push('whyHard', 'idea', ['fail', 'ok'], lineNos(src, 'private readonly LegacyPay legacy'), [code('× 100, "EUR"'), has])
  return steps
}

export const adapter: Lesson = {
  id: 'adapter',
  minutes: 3,
  controls: [{ id: 'useAdapter', kind: 'toggle' }],
  defaults: { useAdapter: true },
  story: adapterStory,
  code: { lang: 'C#', source: adapterCode },
}

/* ---------- 9: bridge ---------- */

const SHAPES = ['Triangle', 'Square', 'Pentagon', 'Hexagon']
const RENDERERS = [{ id: 'svg', Name: 'Svg' }, { id: 'canvas', Name: 'Canvas' }, { id: 'print', Name: 'Print' }]

function bridgeCode(p: Params): string {
  const ms = Number(p.shapes), n = Number(p.renderers)
  if (p.useBridge !== true) {
    const keep = SHAPES.slice(0, ms).flatMap((s) => RENDERERS.slice(0, n).map((r) => `public class ${r.Name}${s} `))
    return bridgeDirectSrc.split('\n').filter((l) => !l || keep.some((k) => l.startsWith(k))).join('\n')
  }
  const drop = [
    ...RENDERERS.slice(n).flatMap((r) => classBlock(bridgeSrc, `public class ${r.Name}Renderer`)),
    ...SHAPES.slice(ms).flatMap((s) => lineNos(bridgeSrc, `public class ${s}(`)),
  ]
  return dropLines(bridgeSrc, drop)
}

function bridgeStory(p: Params): Step[] {
  const ms = Number(p.shapes), n = Number(p.renderers)
  const on = p.useBridge === true
  const src = bridgeCode(p)
  const steps: Step[] = []
  const classes = on ? ms + n : ms * n
  let shown = 0, addCost: number | null = null

  const push = (key: string, tag: Step['tag'], hub: Status, parts: (i: number) => Partial<FleetServer>, lines: number[], hubCubes = 0) =>
    steps.push({
      key, tag, lines,
      scene: fleet('shapes', hub, { chip: chip('chips.shapes', { n: ms }), stack: hubCubes }, RENDERERS.slice(0, n).map((r, i) => ({ id: r.id, ...parts(i) }))),
      metrics: [m('classes', shown, 'count', shown > ms + n ? 'fail' : shown ? 'ok' : 'idle'), m('addRenderer', addCost, 'count', addCost === null ? 'idle' : addCost > 1 ? 'fail' : 'ok')],
      params: { shapes: ms, renderers: n, classes, mn: ms * n, sum: ms + n },
    })

  push('start', 'trigger', 'idle', () => ({}), [])
  if (!on) {
    shown = classes
    push('combine', 'problem', 'idle', () => ({ status: 'fail', stack: ms, chip: chip('chips.classes', { n: ms }) }), src.split('\n').map((_, i) => i + 1).filter((i) => src.split('\n')[i - 1].trim()))
    push('count', 'problem', 'idle', () => ({ status: 'fail', stack: ms, chip: chip('chips.classes', { n: ms }) }), lineNos(src, 'Square '))
    addCost = ms
    push('addHard', 'problem', 'idle', () => ({ status: 'fail', stack: ms, chip: chip('chips.classes', { n: ms }) }), lineNos(src, `${RENDERERS[0].Name}`))
    push('copies', 'problem', 'idle', () => ({ status: 'fail', stack: ms, chip: chip('chips.classes', { n: ms }) }), lineNos(src, 'Square '))
    push('whyHard', 'idea', 'idle', () => ({ status: 'fail', stack: ms, chip: chip('chips.classes', { n: ms }) }), lineNos(src, 'Square '))
    return steps
  }
  push('split', 'idea', 'running', () => ({}), lineNos(src, 'public abstract class Shape', 'protected IRenderer Renderer', 'public abstract void Draw()'))
  shown = ms
  push('shapesStep', 'build', 'ok', () => ({}), lineNos(src, ') : Shape(r)'), ms)
  shown = ms + n
  push('renderersStep', 'build', 'ok', () => ({ status: 'ok', chip: chip('chips.classes', { n: 1 }) }), lineNos(src, ' : IRenderer'), ms)
  push('draw', 'build', 'running', (i) => ({ status: i === 1 ? 'running' : 'ok', traffic: i === 1 ? 1 : 0, chip: chip('chips.classes', { n: 1 }) }), lineNos(src, 'new Square(new CanvasRenderer()).Draw()', 'class Square('), ms)
  addCost = 1
  push('add', 'deploy', 'ok', () => ({ status: 'ok', chip: chip('chips.classes', { n: 1 }) }), lineNos(src, 'public interface IRenderer'), ms)
  push('why', 'idea', 'ok', () => ({ status: 'ok', chip: chip('chips.classes', { n: 1 }) }), lineNos(src, 'protected IRenderer Renderer'), ms)
  return steps
}

export const bridge: Lesson = {
  id: 'bridge',
  minutes: 3,
  controls: [
    { id: 'shapes', kind: 'slider', min: 2, max: 4, step: 1, unit: 'count' },
    { id: 'renderers', kind: 'slider', min: 2, max: 3, step: 1, unit: 'count' },
    { id: 'useBridge', kind: 'toggle' },
  ],
  defaults: { shapes: 3, renderers: 3, useBridge: true },
  story: bridgeStory,
  code: { lang: 'C#', source: bridgeCode },
}

/* ---------- 10: composite ---------- */

/** The drive: [id, parent] in display order, with sizes in KB for the files. */
const DRIVE: [string, string | null][] = [
  ['drive', null], ['docs', 'drive'], ['report1', 'docs'], ['notes', 'docs'], ['photos', 'drive'], ['cat', 'photos'], ['readme', 'drive'],
]
const KB: Record<string, number> = { report1: 120, notes: 4, cat: 900, readme: 2, shortcut: 1 }
const TARGET: Record<string, string> = { file: 'report1', folder: 'docs', drive: 'drive' }

const compositeCode = (p: Params) => (p.useComposite === true ? compositeSrc : typecheckSrc)

function compositeStory(p: Params): Step[] {
  const on = p.useComposite === true
  const src = compositeCode(p)
  const target = TARGET[String(p.ask)] ?? 'docs'
  const steps: Step[] = []
  let pairs = DRIVE
  const kids = (id: string) => pairs.filter(([, parent]) => parent === id).map(([c]) => c)
  const under = (id: string): string[] => [id, ...kids(id).flatMap(under)]
  const sizeOf = (id: string): number => KB[id] ?? kids(id).reduce((a, c) => a + sizeOf(c), 0)
  const subtree = under(target)
  const leaves = subtree.filter((id) => !kids(id).length)
  const folders = subtree.filter((id) => kids(id).length)
  const total = sizeOf(target)

  let calls = 0, edits = 0, shownTotal: number | null = null
  const st: Record<string, Status> = {}
  const chips: Record<string, Chip | undefined> = {}
  const push = (key: string, tag: Step['tag'], lines: number[]) =>
    steps.push({
      key, tag, lines,
      scene: tree(pairs, { ...st }, { ...chips }),
      metrics: [m('sizeCalls', calls, 'count', calls ? 'ok' : 'idle'), m('totalKb', shownTotal, 'num', shownTotal === null ? 'idle' : 'ok'), m('explorerEdits', edits, 'count', edits ? 'fail' : 'ok')],
      params: { target: `t:nodes.${target}`, total, calls: subtree.length, files: leaves.length },
    })

  st[target] = 'running'
  chips[target] = code(on ? 'Size()' : 'SizeOf(item)')
  push('ask', 'trigger', lineNos(src, on ? 'public static long Show' : 'public static long SizeOf'))

  if (!folders.length) {
    calls = 1
    chips[target] = chip('chips.kb', { n: KB[target] })
    st[target] = 'ok'
    push(on ? 'leaf' : 'leafCheck', 'build', lineNos(src, on ? 'public long Size() => kb;' : 'FileItem file => file.Kb'))
  } else {
    if (!on) push('check', 'build', lineNos(src, 'FileItem file => file.Kb', 'Folder folder =>'))
    for (const id of leaves) { st[id] = 'running'; chips[id] = chip('chips.kb', { n: KB[id] }) }
    calls = subtree.length
    push('down', 'build', on ? lineNos(src, 'items.Sum(item => item.Size())', 'public long Size() => kb;') : lineNos(src, 'folder.Items.Sum(SizeOf)', 'FileItem file => file.Kb'))
    for (const id of leaves) st[id] = 'ok'
    for (const id of [...folders].reverse()) { st[id] = 'ok'; chips[id] = chip('chips.kb', { n: sizeOf(id) }) }
    push('up', 'build', lineNos(src, on ? 'items.Sum(item => item.Size())' : 'folder.Items.Sum(SizeOf)'))
  }
  shownTotal = total
  push('answer', 'result', lineNos(src, on ? 'public static long Show' : 'public static long SizeOf'))

  // A new kind of item lands in Docs.
  pairs = [...DRIVE.slice(0, 4), ['shortcut', 'docs'], ...DRIVE.slice(4)]
  for (const id of Object.keys(st)) st[id] = 'idle'
  for (const id of Object.keys(chips)) chips[id] = undefined
  if (on) {
    st.shortcut = 'ok'
    chips.shortcut = chip('chips.kb', { n: 1 })
    push('add', 'deploy', block(src, 'public class Shortcut', '}'))
    push('why', 'idea', lineNos(src, 'public interface IItem', 'long Size();'))
  } else {
    st.shortcut = 'fail'
    st.docs = 'fail'
    chips.shortcut = code('NotSupportedException')
    edits = 1
    push('addHard', 'problem', lineNos(src, '_ => throw new NotSupportedException'))
    push('whyHard', 'idea', lineNos(src, 'public static long SizeOf', 'FileItem file => file.Kb', 'Folder folder =>'))
  }
  return steps
}

export const composite: Lesson = {
  id: 'composite',
  minutes: 3,
  controls: [
    { id: 'ask', kind: 'select', options: ['file', 'folder', 'drive'] },
    { id: 'useComposite', kind: 'toggle' },
  ],
  defaults: { ask: 'folder', useComposite: true },
  story: compositeStory,
  code: { lang: 'C#', source: compositeCode },
}

/* ---------- 11: decorator ---------- */

/** Layers from the outside in (the first one gets your bytes first), and the KB leaving each one. */
const LAYERS: Record<string, { src: string; wrap: string[]; out: Record<string, number> }> = {
  gzipCrypto: { src: gzipCryptoSrc, wrap: ['gzip', 'crypto'], out: { gzip: 4, crypto: 4 } },
  cryptoGzip: { src: cryptoGzipSrc, wrap: ['crypto', 'gzip'], out: { crypto: 20, gzip: 20 } },
  gzipOnly: { src: gzipSrc, wrap: ['gzip'], out: { gzip: 4 } },
  cryptoOnly: { src: cryptoSrc, wrap: ['crypto'], out: { crypto: 20 } },
}
const RAW_KB = 20

const decoratorCode = (p: Params) => (LAYERS[String(p.layers)] ?? LAYERS.gzipCrypto).src

function decoratorStory(p: Params): Step[] {
  const choice = LAYERS[String(p.layers)] ? String(p.layers) : 'gzipCrypto'
  const { src, wrap, out } = LAYERS[choice]
  const ids = ['yourCode', ...wrap, 'file']
  const steps: Step[] = []
  const st: Record<string, Status> = {}
  const chips: Record<string, Chip | undefined> = {}
  let wrappers = 0, disk: number | null = null
  const STREAM: Record<string, string> = { gzip: 'GZipStream', crypto: 'CryptoStream' }

  const push = (key: string, tag: Step['tag'], lines: number[], text?: string) =>
    steps.push({
      key, tag, lines, text,
      scene: stack(ids, { ...st }, { ...chips }),
      metrics: [m('wrappers', wrappers, 'count', wrappers ? 'ok' : 'idle'), m('sizeOnDisk', disk, 'num', disk === null ? 'idle' : disk > 10 ? 'fail' : 'ok')],
      params: { raw: RAW_KB, disk: out[wrap.at(-1)!] ?? RAW_KB },
    })

  st.yourCode = 'running'
  chips.yourCode = chip('chips.kb', { n: RAW_KB })
  push('write', 'trigger', lineNos(src, 'public static void Save'))
  st.file = 'ok'
  push('base', 'build', lineNos(src, 'File.Create(path)'))
  for (const id of [...wrap].reverse()) {
    wrappers++
    st[id] = 'ok'
    push(`wrap-${id}`, 'build', lineNos(src, `new ${STREAM[id]}(`), id === 'gzip' ? 'wrapGzip' : 'wrapCrypto')
  }
  for (const id of ids) st[id] = 'running'
  for (const id of wrap) chips[id] = chip('chips.kb', { n: out[id] })
  push('flow', 'build', lineNos(src, '.Write(log)'))
  for (const id of ids) st[id] = 'ok'
  disk = out[wrap.at(-1)!]
  chips.file = chip('chips.kb', { n: disk })
  const result = choice === 'gzipCrypto' ? 'resultGood' : choice === 'cryptoGzip' ? 'resultBad' : choice === 'gzipOnly' ? 'resultGzip' : 'resultCrypto'
  if (choice === 'cryptoGzip') st.gzip = 'fail'
  if (choice === 'gzipOnly') st.file = 'fail'
  push('result', choice === 'gzipCrypto' || choice === 'cryptoOnly' ? 'result' : 'problem', lineNos(src, ...wrap.map((id) => `new ${STREAM[id]}(`)), result)
  push('same', 'idea', lineNos(src, 'using Stream'))
  push('why', 'idea', lineNos(src, ...wrap.map((id) => `new ${STREAM[id]}(`)))
  return steps
}

export const decorator: Lesson = {
  id: 'decorator',
  minutes: 3,
  controls: [{ id: 'layers', kind: 'select', options: ['gzipCrypto', 'cryptoGzip', 'gzipOnly', 'cryptoOnly'] }],
  defaults: { layers: 'gzipCrypto' },
  story: decoratorStory,
  code: { lang: 'C#', source: decoratorCode },
}

/* ---------- 12: facade ---------- */

const SUBSYSTEMS = [
  { id: 'inventory', call: 'stock.Reserve(o.Sku);', label: 'Reserve()' },
  { id: 'payments', call: 'pay.Charge(o.Total);', label: 'Charge()' },
  { id: 'shipping', call: 'ship.Book(o.Address);', label: 'Book()' },
  { id: 'mailer', call: 'mail.Confirm(o.Email);', label: 'Confirm()' },
]
const SCREENS = ['WebCheckout', 'MobileCheckout', 'PhoneOrders']

/** Line numbers of a top-level class block (from its declaration to its closing brace) plus the blank line before it. */
function classBlock(source: string, header: string): number[] {
  const lines = source.split('\n')
  const start = lines.findIndex((l) => l.startsWith(header))
  if (start < 0) return []
  const end = lines.findIndex((l, i) => i > start && l === '}')
  const from = start > 0 && lines[start - 1] === '' ? start - 1 : start
  return Array.from({ length: end - from + 1 }, (_, i) => from + i + 1)
}

function facadeCode(p: Params): string {
  const n = Number(p.screens)
  if (p.useFacade === true) return dropLines(facadeSrc, SCREENS.slice(n).flatMap((s) => lineNos(facadeSrc, `public class ${s}(`)))
  return dropLines(facadeDirectSrc, SCREENS.slice(n).flatMap((s) => classBlock(facadeDirectSrc, `public class ${s}(`)))
}

function facadeStory(p: Params): Step[] {
  const on = p.useFacade === true
  const n = Number(p.screens)
  const src = facadeCode(p)
  const steps: Step[] = []
  let calls: number | null = null, known: number | null = null, edits: number | null = null

  const push = (key: string, tag: Step['tag'], hub: Status, lit: number[], lines: number[], partStatus: Status = 'idle', hubChip?: Chip, shippingStatus?: Status) =>
    steps.push({
      key, tag, lines,
      scene: fleet(on ? 'facade' : 'screens', hub, { chip: hubChip ?? (on ? code('PlaceOrder()') : chip('chips.screens', { n })) }, SUBSYSTEMS.map((s, i) => ({
        id: s.id,
        status: s.id === 'shipping' && shippingStatus ? shippingStatus : lit.includes(i) ? 'running' : partStatus,
        traffic: lit.includes(i) ? 1 : 0,
        chip: code(s.label),
      }))),
      metrics: [m('callsPerOrder', calls, 'count', calls === null ? 'idle' : calls > 1 ? 'fail' : 'ok'), m('classesKnown', known, 'count', known === null ? 'idle' : known > 1 ? 'fail' : 'ok'), m('screenEdits', edits, 'count', edits === null ? 'idle' : edits ? 'fail' : 'ok')],
      params: { screens: n },
    })

  push('need', 'trigger', 'idle', [], lineNos(src, 'public class Inventory', 'public class Payments', 'public class Shipping', 'public class Mailer'))
  if (on) {
    push('wrap', 'build', 'running', [], lineNos(src, 'public class OrderFacade', 'public void PlaceOrder'))
    calls = 1
    known = 1
    push('call', 'build', 'running', [0, 1, 2, 3], [...lineNos(src, 'orders.PlaceOrder(o)'), ...SUBSYSTEMS.flatMap((s) => lineNos(src, s.call))])
    push('done', 'result', 'ok', [], lineNos(src, 'orders.PlaceOrder(o)'), 'ok')
    edits = 0
    push('change', 'deploy', 'ok', [], lineNos(src, 'ship.Book(o.Address);'), 'ok', undefined, 'running')
    push('still', 'idea', 'ok', [], lineNos(src, 'public class Shipping'), 'ok')
    push('why', 'idea', 'ok', [], lineNos(src, 'public void PlaceOrder'), 'ok')
    return steps
  }
  known = 4
  push('direct', 'problem', 'running', [], lineNos(src, ...SCREENS.slice(0, n).map((s) => `public class ${s}(`)))
  calls = 4
  push('calls', 'build', 'running', [0, 1, 2, 3], lineNos(src, ...SUBSYSTEMS.map((s) => s.call)))
  push('done', 'result', 'ok', [], lineNos(src, 'public void Submit'), 'ok')
  edits = n
  push('changeHard', 'problem', 'fail', [], lineNos(src, 'ship.Book(o.Address);'), 'ok', undefined, 'running')
  push('whyHard', 'idea', 'fail', [], lineNos(src, ...SCREENS.slice(0, n).map((s) => `public class ${s}(`)), 'ok')
  return steps
}

export const facade: Lesson = {
  id: 'facade',
  minutes: 3,
  controls: [
    { id: 'useFacade', kind: 'toggle' },
    { id: 'screens', kind: 'slider', min: 1, max: 3, step: 1, unit: 'count' },
  ],
  defaults: { useFacade: true, screens: 2 },
  story: facadeStory,
  code: { lang: 'C#', source: facadeCode },
}

/* ---------- 13: flyweight ---------- */

/** Thousands separators with Western digits in every language, like the `num` metric unit. */
const group = (n: number) => n.toLocaleString('en-US')

export const KIND_MB = 2 // about 2 MB of mesh and texture per kind of tree (illustrative)
export const TREE_BYTES = 24 // a Tree struct: three floats and a reference, measured on 64-bit .NET
export const KINDS = 3

const flyweightCode = (p: Params) => (p.share === true ? flyweightSrc : flyweightCopySrc)

/** Memory in MB for n trees, shared or copied. */
export const forestMb = (n: number, share: boolean) => (share ? KINDS * KIND_MB + (n * TREE_BYTES) / 1e6 : n * KIND_MB)

function flyweightStory(p: Params): Step[] {
  const share = p.share === true
  const n = Number(p.trees)
  const src = flyweightCode(p)
  const steps: Step[] = []
  let trees: number | null = null, mb: number | null = null, loads: number | null = null
  const SAMPLE = ['t1', 't2', 't3', 't4']
  const KIND_NAMES = ['oak', 'pine', 'birch', 'oak']

  const push = (key: string, tag: Step['tag'], hub: Status, part: (i: number) => Partial<FleetServer>, lines: number[], hubExtras: Parameters<typeof fleet>[2] = {}) =>
    steps.push({
      key, tag, lines,
      scene: fleet(share ? 'kinds' : 'disk', hub, hubExtras, SAMPLE.map((id, i) => ({ id, labelKey: 'nodes.treeN', ...part(i) }))),
      metrics: [m('trees', trees, 'num', trees === null ? 'idle' : 'ok'), m('memory', mb === null ? null : Math.round(mb * 10) / 10, 'MB', mb === null ? 'idle' : mb > 1000 ? 'fail' : 'ok'), m('fileLoads', loads, 'num', loads === null ? 'idle' : loads > KINDS * 2 ? 'fail' : 'ok')],
      params: { trees: group(n), mb: group(Math.round(forestMb(n, share))), kindMb: KIND_MB, bytes: TREE_BYTES, kinds: KINDS, loads: group(share ? KINDS * 2 : n * 2) },
    })

  push('forest', 'trigger', 'idle', () => ({}), lineNos(src, 'public static Tree Plant'))
  push('heavy', 'problem', 'idle', () => ({ chip: chip('chips.mb', { n: KIND_MB }) }), lineNos(src, '.mesh', '.png'))
  if (share) {
    push('split', 'idea', 'running', () => ({}), lineNos(src, 'public readonly record struct Tree', 'public sealed class TreeKind'))
    loads = KINDS * 2
    push('cache', 'build', 'ok', () => ({}), block(src, 'public static TreeKind Get', 'return kind;'), { chip: chip('chips.kinds', { n: KINDS }), stack: KINDS })
    trees = n
    mb = forestMb(n, true)
    push('plant', 'build', 'ok', (i) => ({ status: 'ok', traffic: 1, chip: code(KIND_NAMES[i]) }), lineNos(src, 'TreeKinds.Get(name)', 'public readonly record struct Tree'), { chip: chip('chips.kinds', { n: KINDS }), stack: KINDS })
    push('total', 'result', 'ok', (i) => ({ status: 'ok', traffic: 1, chip: code(KIND_NAMES[i]) }), lineNos(src, 'public void Draw() => Kind.Draw'), { chip: chip('chips.kinds', { n: KINDS }), stack: KINDS })
    push('why', 'idea', 'ok', (i) => ({ status: 'ok', traffic: 1, chip: code(KIND_NAMES[i]) }), lineNos(src, 'private static readonly Dictionary<string, TreeKind> cache'), { chip: chip('chips.kinds', { n: KINDS }), stack: KINDS })
    return steps
  }
  trees = n
  loads = n * 2
  mb = forestMb(n, false)
  push('copyEach', 'problem', 'running', () => ({ status: 'fail', traffic: 1, stack: 2, chip: chip('chips.mb', { n: KIND_MB }) }), lineNos(src, 'private readonly byte[] mesh', 'private readonly byte[] texture'))
  push('totalHard', 'problem', 'fail', () => ({ status: 'fail', traffic: 1, stack: 2, chip: chip('chips.mb', { n: KIND_MB }) }), lineNos(src, 'public int Bytes'))
  push('whyHard', 'idea', 'fail', () => ({ status: 'fail', stack: 2, chip: chip('chips.mb', { n: KIND_MB }) }), lineNos(src, 'public sealed class Tree('))
  return steps
}

export const flyweight: Lesson = {
  id: 'flyweight',
  minutes: 3,
  controls: [
    { id: 'trees', kind: 'select', options: ['1000', '10000', '100000'] },
    { id: 'share', kind: 'toggle' },
  ],
  defaults: { trees: '10000', share: true },
  story: flyweightStory,
  code: { lang: 'C#', source: flyweightCode },
}

/* ---------- 14: proxy ---------- */

const PROXIES: Record<string, { src: string; Name: string }> = {
  cache: { src: proxyCacheSrc, Name: 'CachingReports' },
  access: { src: proxyAccessSrc, Name: 'GuardedReports' },
  lazy: { src: proxyLazySrc, Name: 'LazyReports' },
}
export const STORE_MS = 800 // about how long one report takes to build (illustrative)
export const OPEN_MS = 2000 // about how long opening the store takes (illustrative)

const proxyCode = (p: Params) => (PROXIES[String(p.kind)] ?? PROXIES.cache).src

function proxyStory(p: Params): Step[] {
  const kind = PROXIES[String(p.kind)] ? String(p.kind) : 'cache'
  const { src, Name } = PROXIES[kind]
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let storeCalls = 0, wait: number | null = null, refused = 0

  const push = (key: string, tag: Step['tag'], st: [Status, Status, Status], lines: number[], storeChip?: Chip) =>
    steps.push({
      key, tag, lines,
      scene: sequence([actor('dashboard', st[0], code('IReports')), actor('proxy', st[1], code('IReports')), actor('store', st[2], storeChip)], sent, 4),
      metrics: [m('storeCalls', storeCalls, 'count', storeCalls ? 'ok' : 'idle'), m('waitMs', wait, 'ms', wait === null ? 'idle' : wait > 100 ? 'fail' : 'ok'), m('refused', refused, 'count', refused ? 'fail' : 'ok')],
      params: { storeMs: STORE_MS, openMs: OPEN_MS },
    })

  push('setup', 'trigger', ['running', 'idle', 'idle'], lineNos(src, 'public class Dashboard', `public class ${Name}(`))
  if (kind === 'cache') {
    sent.push({ from: 0, to: 1, label: 'Get(7)', kind: 'ok' }, { from: 1, to: 2, label: 'Get(7)', kind: 'ok' })
    storeCalls = 1
    wait = STORE_MS
    push('first', 'build', ['running', 'running', 'running'], lineNos(src, 'report = store.Get(id);', 'cache[id] = report;'))
    sent.push({ from: 0, to: 1, label: 'Get(7)', kind: 'ok' }, { from: 1, to: 0, label: 'cache[7]', kind: 'ok' })
    wait = 1
    push('second', 'result', ['ok', 'ok', 'idle'], lineNos(src, 'if (!cache.TryGetValue(id, out var report))', 'return report;'))
    push('stale', 'problem', ['ok', 'ok', 'running'], lineNos(src, 'private readonly Dictionary<int, string> cache'), chip('chips.changed'))
    push('why', 'idea', ['ok', 'ok', 'ok'], lineNos(src, `public class ${Name}(IReports store) : IReports`))
    return steps
  }
  if (kind === 'access') {
    sent.push({ from: 0, to: 1, label: 'Get(7)', kind: 'ok' }, { from: 1, to: 2, label: 'Get(7)', kind: 'ok' })
    storeCalls = 1
    wait = STORE_MS
    push('allowed', 'build', ['running', 'running', 'running'], lineNos(src, 'canRead() ? store.Get(id)'))
    sent.push({ from: 0, to: 1, label: 'Get(9)', kind: 'warn' }, { from: 1, to: 0, label: 'throw', kind: 'warn' })
    refused = 1
    wait = 0
    push('denied', 'result', ['fail', 'ok', 'idle'], lineNos(src, 'throw new UnauthorizedAccessException()'))
    push('one', 'idea', ['ok', 'ok', 'ok'], lineNos(src, `public class ${Name}(`))
    push('why', 'idea', ['ok', 'ok', 'ok'], lineNos(src, `public class ${Name}(`))
    return steps
  }
  wait = 0
  push('start', 'build', ['ok', 'ok', 'idle'], lineNos(src, 'private IReports? store;'), chip('chips.notYet'))
  sent.push({ from: 0, to: 1, label: 'Get(7)', kind: 'ok' }, { from: 1, to: 2, label: 'open() + Get(7)', kind: 'ok' })
  storeCalls = 1
  wait = OPEN_MS + STORE_MS
  push('firstUse', 'build', ['running', 'running', 'running'], lineNos(src, 'store ??= open();', 'return store.Get(id);'))
  sent.push({ from: 0, to: 1, label: 'Get(8)', kind: 'ok' }, { from: 1, to: 2, label: 'Get(8)', kind: 'ok' })
  storeCalls = 2
  wait = STORE_MS
  push('again', 'result', ['ok', 'ok', 'ok'], lineNos(src, 'return store.Get(id);'))
  push('why', 'idea', ['ok', 'ok', 'ok'], lineNos(src, `public class ${Name}(`))
  return steps
}

export const proxy: Lesson = {
  id: 'proxy',
  minutes: 3,
  controls: [{ id: 'kind', kind: 'select', options: ['cache', 'access', 'lazy'] }],
  defaults: { kind: 'cache' },
  story: proxyStory,
  code: { lang: 'C#', source: proxyCode },
}
