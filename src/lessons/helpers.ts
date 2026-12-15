import type { Chip, FleetServer, FleetState, Hue, Metric, RouteState, SeqActor, SeqMessage, SequenceState, StackState, Status, TreeState, Unit } from '../story/types'

export const m = (id: string, n: number | null, unit: Unit, state: Status = 'idle'): Metric => ({ id, n, unit, state })
export const chip = (key: string, params?: Chip['params']): Chip => ({ key, params })
/** A chip showing a code identifier as it is written (class and method names are never translated). */
export const code = (s: string): Chip => chip('chips.code', { s })

const STYLE: Record<string, { icon: string; hue: Hue }> = {
  // lesson 1
  checkout: { icon: 'card', hue: 'violet' },
  email: { icon: 'mail', hue: 'sky' },
  sms: { icon: 'phone', hue: 'mint' },
  push: { icon: 'inbox', hue: 'butter' },
  fake: { icon: 'test', hue: 'peach' },
  // lesson 2
  drone: { icon: 'cpu', hue: 'violet' },
  camera: { icon: 'camera', hue: 'sky' },
  gps: { icon: 'globe', hue: 'mint' },
  speaker: { icon: 'tv', hue: 'butter' },
  light: { icon: 'zap', hue: 'peach' },
  // lesson 3
  app: { icon: 'laptop', hue: 'violet' },
  exporter: { icon: 'build', hue: 'sky' },
  writer: { icon: 'doc', hue: 'butter' },
  // lesson 4
  kit: { icon: 'build', hue: 'violet' },
  level: { icon: 'terminal', hue: 'violet' },
  ground: { icon: 'card', hue: 'butter' },
  tree: { icon: 'flag', hue: 'mint' },
  enemy: { icon: 'zap', hue: 'peach' },
  // lesson 5
  builder: { icon: 'build', hue: 'violet' },
  title: { icon: 'flag', hue: 'butter' },
  table: { icon: 'card', hue: 'sky' },
  chart: { icon: 'tv', hue: 'mint' },
  summary: { icon: 'book', hue: 'peach' },
  report: { icon: 'doc', hue: 'violet' },
  // lesson 6
  spawner: { icon: 'terminal', hue: 'violet' },
  proto: { icon: 'build', hue: 'mint' },
  clone: { icon: 'build', hue: 'sky' },
  // lesson 7
  threadA: { icon: 'cpu', hue: 'sky' },
  settings: { icon: 'lock', hue: 'butter' },
  threadB: { icon: 'cpu', hue: 'mint' },
  // lesson 8
  adapter: { icon: 'build', hue: 'mint' },
  legacy: { icon: 'server', hue: 'peach' },
  // lesson 9
  shapes: { icon: 'build', hue: 'violet' },
  svg: { icon: 'globe', hue: 'sky' },
  canvas: { icon: 'tv', hue: 'mint' },
  print: { icon: 'doc', hue: 'butter' },
  // lesson 10
  drive: { icon: 'cache', hue: 'violet' },
  docs: { icon: 'inbox', hue: 'sky' },
  report1: { icon: 'doc', hue: 'butter' },
  notes: { icon: 'doc', hue: 'butter' },
  photos: { icon: 'inbox', hue: 'mint' },
  cat: { icon: 'camera', hue: 'peach' },
  readme: { icon: 'doc', hue: 'butter' },
  shortcut: { icon: 'flag', hue: 'peach' },
  // lesson 11 (stack layers use the hue only)
  yourCode: { icon: 'terminal', hue: 'violet' },
  gzip: { icon: 'build', hue: 'butter' },
  crypto: { icon: 'lock', hue: 'mint' },
  file: { icon: 'doc', hue: 'sky' },
  // lesson 12
  facade: { icon: 'build', hue: 'violet' },
  screens: { icon: 'laptop', hue: 'violet' },
  inventory: { icon: 'cache', hue: 'sky' },
  payments: { icon: 'card', hue: 'butter' },
  shipping: { icon: 'deploy', hue: 'mint' },
  mailer: { icon: 'mail', hue: 'peach' },
  // lesson 13
  kinds: { icon: 'build', hue: 'mint' },
  disk: { icon: 'cache', hue: 'violet' },
  t1: { icon: 'flag', hue: 'mint' },
  t2: { icon: 'flag', hue: 'mint' },
  t3: { icon: 'flag', hue: 'mint' },
  t4: { icon: 'flag', hue: 'mint' },
  // lesson 14
  dashboard: { icon: 'tv', hue: 'violet' },
  proxy: { icon: 'lock', hue: 'butter' },
  store: { icon: 'cache', hue: 'sky' },
  // lesson 15
  board: { icon: 'tv', hue: 'violet' },
  ana: { icon: 'users', hue: 'sky' },
  ben: { icon: 'users', hue: 'mint' },
  cy: { icon: 'users', hue: 'butter' },
  dee: { icon: 'users', hue: 'peach' },
  // lesson 16
  rText: { icon: 'doc', hue: 'sky' },
  parse: { icon: 'build', hue: 'butter' },
  validate: { icon: 'gate', hue: 'mint' },
  save: { icon: 'cache', hue: 'violet' },
  // lesson 17
  sPending: { icon: 'inbox', hue: 'sky' },
  sPaid: { icon: 'card', hue: 'butter' },
  sShipped: { icon: 'deploy', hue: 'mint' },
  sCancelled: { icon: 'undo', hue: 'peach' },
  // lesson 18 (stack layers use the hue only)
  h3: { icon: 'doc', hue: 'peach' },
  h2: { icon: 'doc', hue: 'mint' },
  h1: { icon: 'doc', hue: 'butter' },
  docText: { icon: 'doc', hue: 'violet' },
  // lesson 19
  song1: { icon: 'phone', hue: 'sky' },
  song2: { icon: 'phone', hue: 'mint' },
  song3: { icon: 'phone', hue: 'butter' },
  song4: { icon: 'phone', hue: 'peach' },
  song5: { icon: 'phone', hue: 'violet' },
  // lesson 20
  match: { icon: 'flag', hue: 'violet' },
  scoreboard: { icon: 'tv', hue: 'sky' },
  phoneApp: { icon: 'phone', hue: 'mint' },
  commentary: { icon: 'doc', hue: 'butter' },
  stats: { icon: 'cpu', hue: 'peach' },
  // lesson 21
  req: { icon: 'laptop', hue: 'violet' },
  signedIn: { icon: 'lock', hue: 'butter' },
  rateLimit: { icon: 'gate', hue: 'peach' },
  cacheH: { icon: 'cache', hue: 'sky' },
  reportH: { icon: 'doc', hue: 'mint' },
  // lesson 22
  form: { icon: 'laptop', hue: 'violet' },
  country: { icon: 'globe', hue: 'sky' },
  shippingList: { icon: 'deploy', hue: 'mint' },
  coupon: { icon: 'card', hue: 'butter' },
  totalLabel: { icon: 'flag', hue: 'peach' },
  // lesson 23 (stack layers use the hue only)
  save3: { icon: 'doc', hue: 'peach' },
  save2: { icon: 'doc', hue: 'mint' },
  save1: { icon: 'doc', hue: 'butter' },
  hero: { icon: 'users', hue: 'violet' },
  // lesson 24
  docRoot: { icon: 'book', hue: 'violet' },
  heading: { icon: 'flag', hue: 'butter' },
  para1: { icon: 'doc', hue: 'sky' },
  image: { icon: 'camera', hue: 'mint' },
  para2: { icon: 'doc', hue: 'sky' },
  // lesson 25
  iOr: { icon: 'build', hue: 'violet' },
  iAnd: { icon: 'build', hue: 'butter' },
  iTotal: { icon: 'card', hue: 'sky' },
  iMember: { icon: 'users', hue: 'mint' },
  iItems: { icon: 'inbox', hue: 'peach' },
}

/** A route scene: node ids in order, a status per node, where the marker is, and what it carries. */
export function route(ids: string[], st: Record<string, Status>, at: string, packet: string, chips: Record<string, Chip | undefined> = {}): RouteState {
  return {
    kind: 'route',
    commit: packet,
    at: Math.max(0, ids.indexOf(at)),
    nodes: ids.map((id) => ({ id, ...STYLE[id], status: st[id] ?? 'idle', chip: chips[id] })),
  }
}

export function actor(id: string, status: Status, chipSpec?: Chip): SeqActor {
  return { id, ...STYLE[id], status, chip: chipSpec }
}

export function sequence(actors: SeqActor[], messages: SeqMessage[], rows: number): SequenceState {
  return { kind: 'sequence', actors, messages: [...messages], rows }
}

/** One hub and up to four parts; `lit` parts get a busy lane from the hub. */
export function fleet(hub: string, hubStatus: Status, hubExtras: Partial<FleetState['lb']>, parts: (Partial<FleetServer> & { id: string })[]): FleetState {
  return {
    kind: 'fleet',
    lb: { id: hub, ...STYLE[hub], status: hubStatus, ...hubExtras },
    servers: parts.map((p) => ({ ...STYLE[p.id], status: 'idle', traffic: 0, ...p }) as FleetServer),
  }
}

/** 1-based numbers of the lines that contain any of the given snippets of text. */
export function lineNos(source: string, ...needles: string[]): number[] {
  const out: number[] = []
  source.split('\n').forEach((line, i) => {
    if (needles.some((n) => line.includes(n))) out.push(i + 1)
  })
  return out
}

/** Lines from the one containing `from` to the first later line containing `to`, inclusive. */
export function block(source: string, from: string, to: string): number[] {
  const lines = source.split('\n')
  const a = lines.findIndex((l) => l.includes(from))
  if (a < 0) return []
  const b = lines.findIndex((l, i) => i >= a && l.includes(to))
  const end = b < 0 ? a : b
  return Array.from({ length: end - a + 1 }, (_, i) => a + i + 1)
}

/** Replace several names at once (so `Ice -> Sand` and `Sand -> ...` never chain). */
export function rename(source: string, map: Record<string, string>): string {
  const keys = Object.keys(map).sort((a, b) => b.length - a.length)
  if (!keys.length) return source
  const re = new RegExp(keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g')
  return source.replace(re, (k) => map[k])
}

/** A tree scene from `[id, parent]` pairs in display order, with statuses and chips per node id. */
export function tree(pairs: [string, string | null][], st: Record<string, Status>, chips: Record<string, Chip | undefined> = {}): TreeState {
  return { kind: 'tree', nodes: pairs.map(([id, parent]) => ({ id, parent, ...STYLE[id], status: st[id] ?? 'idle', chip: chips[id] })) }
}

/** A stack scene: layer ids from the top, with statuses and chips per layer. */
export function stack(ids: string[], st: Record<string, Status>, chips: Record<string, Chip | undefined> = {}): StackState {
  return { kind: 'stack', layers: ids.map((id) => ({ id, hue: STYLE[id].hue, status: st[id] ?? 'idle', chip: chips[id] })) }
}

/** The source without the lines whose (1-based) numbers are listed. */
export function dropLines(source: string, drop: number[]): string {
  const gone = new Set(drop)
  return source.split('\n').filter((_, i) => !gone.has(i + 1)).join('\n')
}

/** Line numbers of a top-level class block (from its declaration to its closing brace) plus the blank line before it. */
export function classBlock(source: string, header: string): number[] {
  const lines = source.split('\n')
  const start = lines.findIndex((l) => l.startsWith(header))
  if (start < 0) return []
  const end = lines.findIndex((l, i) => i > start && l === '}')
  const from = start > 0 && lines[start - 1] === '' ? start - 1 : start
  return Array.from({ length: end - from + 1 }, (_, i) => from + i + 1)
}
