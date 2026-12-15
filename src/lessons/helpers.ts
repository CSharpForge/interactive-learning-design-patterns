import type { Chip, FleetServer, FleetState, Hue, Metric, RouteState, SeqActor, SeqMessage, SequenceState, Status, Unit } from '../story/types'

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
