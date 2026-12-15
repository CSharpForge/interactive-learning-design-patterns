import { describe, expect, it } from 'vitest'
import i18n from '../i18n'
import type { Lesson, Params, Step } from '../story/types'
import { chapters, lessons } from './index'
import { BOOKS, READING, SOURCES, WITHOUT_BOOK } from './sources'

function combos(l: Lesson): Params[] {
  let out: Params[] = [{ ...l.defaults }]
  for (const c of l.controls) {
    const values: (string | number | boolean)[] =
      c.kind === 'select' ? c.options : c.kind === 'toggle' ? [true, false] : [c.min, Math.round((c.min + c.max) / 2 / c.step) * c.step, c.max]
    out = out.flatMap((p) => values.map((v) => ({ ...p, [c.id]: v })))
  }
  return out
}

const has = (key: string) => i18n.exists(key, { lng: 'en' })

describe('lesson registry', () => {
  it('has unique ids, sequential numbers and 25 lessons in 5 chapters', () => {
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
    expect(lessons.map((l) => l.number)).toEqual(lessons.map((_, i) => i + 1))
    expect(lessons).toHaveLength(25)
    expect(chapters).toHaveLength(5)
  })

  it('has English text for every chapter and lesson header', () => {
    for (const c of chapters) {
      expect(has(`chapters.${c.id}.title`), c.id).toBe(true)
      expect(has(`chapters.${c.id}.blurb`), c.id).toBe(true)
    }
    for (const l of lessons) {
      for (const f of ['title', 'body', 'notice']) expect(has(`lessons.${l.id}.${f}`), `${l.id}.${f}`).toBe(true)
      for (const c of l.controls) {
        expect(has(`lessons.${l.id}.controls.${c.id}.label`), `${l.id} control ${c.id}`).toBe(true)
        if (c.kind === 'select') for (const o of c.options) expect(has(`lessons.${l.id}.controls.${c.id}.options.${o}`), `${l.id} option ${o}`).toBe(true)
      }
    }
  })
})

describe.each(lessons.map((l) => [l.id, l] as const))('story: %s', (_id, lesson) => {
  const base = lesson.textBase ?? `lessons.${lesson.id}.steps`

  it('plays under every control combination with complete text', () => {
    for (const p of combos(lesson)) {
      const steps: Step[] = lesson.story(p)
      const where = JSON.stringify(p)
      expect(steps.length, where).toBeGreaterThanOrEqual(3)
      expect(new Set(steps.map((s) => s.key)).size, `unique keys ${where}`).toBe(steps.length)
      for (const s of steps) {
        for (const f of ['short', 'title', 'body', 'changed']) expect(has(`${base}.${s.text ?? s.key}.${f}`), `${where} ${s.key}.${f}`).toBe(true)
        expect(has(`tags.${s.tag}`), s.tag).toBe(true)
        for (const mt of s.metrics) {
          expect(has(`metrics.${mt.id}`), `metric ${mt.id}`).toBe(true)
          expect(has(`units.${mt.unit}`), `unit ${mt.unit}`).toBe(true)
        }
        const sc = s.scene
        const named = sc.kind === 'route' ? sc.nodes : sc.kind === 'fleet' ? [sc.lb, ...sc.servers] : sc.kind === 'sequence' ? sc.actors : sc.kind === 'stack' ? sc.layers : sc.kind === 'tree' ? sc.nodes : []
        for (const n of named) {
          expect(has(n.labelKey ?? `nodes.${n.id}`), `label ${n.id}`).toBe(true)
          if (n.chip) expect(has(n.chip.key), n.chip.key).toBe(true)
        }
        if (sc.kind === 'route') expect(sc.at).toBeLessThan(sc.nodes.length)
        if (sc.kind === 'fleet') expect(sc.servers.length).toBeLessThanOrEqual(4)
        if (sc.kind === 'sequence') {
          expect(sc.actors.length).toBeLessThanOrEqual(3)
          expect(sc.messages.length).toBeLessThanOrEqual(sc.rows)
          for (const msg of sc.messages) {
            expect(msg.from).toBeLessThan(sc.actors.length)
            expect(msg.to).toBeLessThan(sc.actors.length)
          }
        }
        if (sc.kind === 'stack') expect(sc.layers.length).toBeLessThanOrEqual(5)
        for (const v of Object.values(s.params ?? {})) if (typeof v === 'string' && v.startsWith('t:')) expect(has(v.slice(2)), v).toBe(true)
        if (lesson.code) {
          // Highlighted lines exist in the listing shown for these settings.
          const rows = lesson.code.source(p).replace(/\n+$/, '').split('\n').length
          for (const n of s.lines ?? []) {
            expect(n, `${where} ${s.key} line ${n}`).toBeGreaterThanOrEqual(1)
            expect(n, `${where} ${s.key} line ${n}`).toBeLessThanOrEqual(rows)
          }
        }
      }
      if (lesson.code) expect(steps.some((s) => (s.lines ?? []).length > 0), `${where} highlights code`).toBe(true)
    }
  })
})

describe('lesson depth', () => {
  it.each(lessons.map((l) => [l.id] as const))('%s has notes, a quiz and official sources', (id) => {
    for (const lng of ['en', 'ar']) {
      const deeper = i18n.getResource(lng, 'translation', `lessons.${id}.deeper`) as Record<string, { title: string; body: string }>
      expect(Object.keys(deeper ?? {}).length, `${lng} deeper`).toBeGreaterThanOrEqual(2)
      const quiz = i18n.getResource(lng, 'translation', `lessons.${id}.quiz`) as Record<string, string>
      for (const f of ['q', 'a', 'b', 'c', 'answer', 'why']) expect(quiz?.[f]?.trim(), `${lng} quiz.${f}`).toBeTruthy()
      expect(['a', 'b', 'c']).toContain(quiz.answer)
    }
    const en = i18n.getResource('en', 'translation', `lessons.${id}.quiz`) as Record<string, string>
    const ar = i18n.getResource('ar', 'translation', `lessons.${id}.quiz`) as Record<string, string>
    expect(ar.answer, 'same answer in every language').toBe(en.answer)
    // Every lesson is based on at least one book chapter that exists, with a note saying what the book adds,
    // unless it is listed in WITHOUT_BOOK (no book on the list covers it), when its official page must be there.
    const reading = READING[id] ?? []
    const sources = SOURCES[id] ?? []
    if (WITHOUT_BOOK[id]) {
      expect(reading.length, 'listed as without a book').toBe(0)
      expect(sources.length, 'official page').toBe(1)
    } else {
      expect(reading.length, 'book chapters').toBeGreaterThanOrEqual(1)
      for (const lng of ['en', 'ar']) {
        const note = i18n.getResource(lng, 'translation', `lessons.${id}.deeper.book`) as { title: string; body: string } | undefined
        expect(note?.body?.trim(), `${lng} book note`).toBeTruthy()
      }
    }
    for (const r of reading) {
      const book: { chapters: Record<number | string, string> } = BOOKS[r.book]
      expect(book.chapters[r.chapter], `${r.book} chapter ${r.chapter}`).toBeTruthy()
      if (r.url) expect(r.url).toMatch(/^https:\/\//)
    }
    // At most one official page to check it online.
    expect(sources.length).toBeLessThanOrEqual(1)
    for (const s of sources) expect(s.url).toMatch(/^https:\/\//)
  })
})

describe('what the lessons teach', () => {
  const story = (id: string, p: Params) => lessons.find((l) => l.id === id)!.story(p)
  const last = (steps: Step[], id: string) => steps.at(-1)!.metrics.find((x) => x.id === id)?.n
  const peak = (steps: Step[], id: string) => Math.max(...steps.map((s) => s.metrics.find((x) => x.id === id)?.n ?? 0))
  const code = (id: string, p: Params) => lessons.find((l) => l.id === id)!.code!.source(p)

  it('with an interface, swapping the channel never edits Checkout and tests send nothing real', () => {
    expect(peak(story('interface', { notifier: 'sms', useInterface: true }), 'checkoutEdits')).toBe(0)
    expect(peak(story('interface', { notifier: 'sms', useInterface: true }), 'testSends')).toBe(0)
    expect(peak(story('interface', { notifier: 'sms', useInterface: false }), 'checkoutEdits')).toBe(1)
    expect(peak(story('interface', { notifier: 'sms', useInterface: false }), 'testSends')).toBe(1)
    expect(code('interface', { notifier: 'push', useInterface: true })).toContain('class PushNotifier : INotifier')
  })

  it('subclasses double with each feature, parts grow by one', () => {
    for (const k of [2, 3, 4]) {
      expect(last(story('composition', { approach: 'inherit', features: k }), 'classes')).toBe(2 ** k)
      expect(last(story('composition', { approach: 'compose', features: k }), 'classes')).toBe(2 + k)
      expect(code('composition', { approach: 'inherit', features: k }).trim().split('\n')).toHaveLength(2 ** k)
    }
  })

  it('a new export format adds two classes and edits nothing', () => {
    const s = story('factory-method', { format: 'csv' })
    expect(last(s, 'newClasses')).toBe(2)
    expect(last(s, 'existingEdits')).toBe(0)
    expect(code('factory-method', { format: 'json' })).toContain('new JsonWriter()')
  })

  it('a kit never mismatches and switches with one edit; new everywhere mismatches', () => {
    expect(peak(story('abstract-factory', { kit: 'desert', useKit: true }), 'mismatched')).toBe(0)
    expect(last(story('abstract-factory', { kit: 'desert', useKit: true }), 'editsToSwitch')).toBe(1)
    expect(peak(story('abstract-factory', { kit: 'desert', useKit: false }), 'mismatched')).toBe(1)
    expect(last(story('abstract-factory', { kit: 'desert', useKit: false }), 'editsToSwitch')).toBe(3)
    expect(code('abstract-factory', { kit: 'desert', useKit: true })).toContain('public class DesertKit : ILevelKit')
  })

  it('the builder refuses a report without a title', () => {
    expect(last(story('builder', { title: true, chart: true, summary: false }), 'reports')).toBe(1)
    expect(last(story('builder', { title: false, chart: true, summary: false }), 'reports')).toBe(0)
    expect(last(story('builder', { title: true, chart: false, summary: false }), 'ctorNulls')).toBe(2)
    expect(code('builder', { title: true, chart: false, summary: true })).toContain('.Title("March").Table().Summary().Build();')
  })

  it('a shallow clone leaks a buff into the prototype, a deep clone does not', () => {
    expect(last(story('prototype', { copy: 'shallow' }), 'protoBuffs')).toBe(1)
    expect(last(story('prototype', { copy: 'deep' }), 'protoBuffs')).toBe(0)
  })

  it('the naive singleton makes two instances under a race, Lazy<T> makes one', () => {
    expect(peak(story('singleton', { threadSafe: false }), 'instances')).toBe(2)
    expect(peak(story('singleton', { threadSafe: true }), 'instances')).toBe(1)
  })

  it('an adapter leaves Checkout untouched; without one every payment call changes', () => {
    expect(peak(story('adapter', { useAdapter: true }), 'checkoutEdits')).toBe(0)
    expect(last(story('adapter', { useAdapter: true }), 'newClasses')).toBe(1)
    expect(peak(story('adapter', { useAdapter: false }), 'checkoutEdits')).toBeGreaterThan(1)
    expect(code('adapter', { useAdapter: true })).toContain('class LegacyPayAdapter(LegacyPay legacy) : IPayments')
  })

  it('a bridge needs shapes + renderers classes, pairs need shapes × renderers', () => {
    for (const shapes of [2, 3, 4]) for (const renderers of [2, 3]) {
      expect(last(story('bridge', { shapes, renderers, useBridge: true }), 'classes')).toBe(shapes + renderers)
      expect(last(story('bridge', { shapes, renderers, useBridge: true }), 'addRenderer')).toBe(1)
      expect(last(story('bridge', { shapes, renderers, useBridge: false }), 'classes')).toBe(shapes * renderers)
      expect(last(story('bridge', { shapes, renderers, useBridge: false }), 'addRenderer')).toBe(shapes)
      const pairs = code('bridge', { shapes, renderers, useBridge: false }).trim().split('\n')
      expect(pairs).toHaveLength(shapes * renderers)
      const split = code('bridge', { shapes, renderers, useBridge: true })
      expect(split.match(/ : IRenderer$/gm)).toHaveLength(renderers)
      expect(split.match(/\) : Shape\(r\)/g)).toHaveLength(shapes)
    }
  })

  it('composite sizes add up, and a new kind breaks only the type-checking explorer', () => {
    expect(last(story('composite', { ask: 'file', useComposite: true }), 'totalKb')).toBe(120)
    expect(last(story('composite', { ask: 'folder', useComposite: true }), 'totalKb')).toBe(124)
    expect(last(story('composite', { ask: 'drive', useComposite: true }), 'totalKb')).toBe(1026)
    expect(peak(story('composite', { ask: 'drive', useComposite: true }), 'sizeCalls')).toBe(7)
    expect(peak(story('composite', { ask: 'drive', useComposite: true }), 'explorerEdits')).toBe(0)
    expect(peak(story('composite', { ask: 'drive', useComposite: false }), 'explorerEdits')).toBe(1)
  })

  it('compressing before encrypting shrinks the file; the other order does not', () => {
    expect(last(story('decorator', { layers: 'gzipCrypto' }), 'sizeOnDisk')).toBeLessThan(10)
    expect(last(story('decorator', { layers: 'cryptoGzip' }), 'sizeOnDisk')).toBeGreaterThan(10)
    expect(last(story('decorator', { layers: 'gzipCrypto' }), 'wrappers')).toBe(2)
    expect(last(story('decorator', { layers: 'gzipOnly' }), 'wrappers')).toBe(1)
    const good = code('decorator', { layers: 'gzipCrypto' })
    expect(good.indexOf('new CryptoStream(file')).toBeLessThan(good.indexOf('new GZipStream(crypto'))
  })

  it('a facade makes one call per order and spares every screen from a shipping change', () => {
    for (const screens of [1, 2, 3]) {
      expect(last(story('facade', { useFacade: true, screens }), 'callsPerOrder')).toBe(1)
      expect(last(story('facade', { useFacade: true, screens }), 'screenEdits')).toBe(0)
      expect(last(story('facade', { useFacade: false, screens }), 'callsPerOrder')).toBe(4)
      expect(last(story('facade', { useFacade: false, screens }), 'screenEdits')).toBe(screens)
      expect(code('facade', { useFacade: false, screens }).match(/public void Submit/g)).toHaveLength(screens)
    }
  })

  it('shared tree kinds keep memory flat; copies grow with every tree', () => {
    const shared = Number(last(story('flyweight', { trees: '100000', share: true }), 'memory'))
    const copied = Number(last(story('flyweight', { trees: '1000', share: false }), 'memory'))
    expect(shared).toBeLessThan(10)
    expect(copied).toBe(2000)
    expect(last(story('flyweight', { trees: '100000', share: true }), 'fileLoads')).toBe(6)
  })

  it('each proxy keeps the interface and does its own job', () => {
    expect(last(story('proxy', { kind: 'cache' }), 'storeCalls')).toBe(1)
    expect(last(story('proxy', { kind: 'access' }), 'refused')).toBe(1)
    expect(last(story('proxy', { kind: 'lazy' }), 'storeCalls')).toBe(2)
    for (const kind of ['cache', 'access', 'lazy']) expect(code('proxy', { kind })).toMatch(/Reports\(.*\) : IReports/)
  })

  it('a strategy ranks players by the comparer passed in, and a new order never edits the board', () => {
    const order = (id: string, o: string) => story(id, { order: o, useStrategy: true }).find((x) => x.key === 'ranked')!.scene
    expect(order('strategy', 'score')).toMatchObject({ kind: 'fleet', servers: [{ id: 'cy' }, { id: 'ana' }, { id: 'dee' }, { id: 'ben' }] })
    expect(order('strategy', 'time')).toMatchObject({ kind: 'fleet', servers: [{ id: 'ben' }, { id: 'dee' }, { id: 'ana' }, { id: 'cy' }] })
    expect(peak(story('strategy', { order: 'name', useStrategy: true }), 'boardEdits')).toBe(0)
    expect(peak(story('strategy', { order: 'name', useStrategy: false }), 'boardEdits')).toBe(1)
    expect(code('strategy', { order: 'time', useStrategy: true })).toContain('board.Ranked(new ByTime())')
  })

  it('the template never saves a bad row; a copied JSON importer that skipped validation does', () => {
    for (const format of ['csv', 'json']) expect(last(story('template-method', { format, useTemplate: true }), 'badSaved')).toBe(0)
    expect(last(story('template-method', { format: 'csv', useTemplate: false }), 'badSaved')).toBe(0)
    expect(last(story('template-method', { format: 'json', useTemplate: false }), 'badSaved')).toBe(1)
    expect(last(story('template-method', { format: 'json', useTemplate: true }), 'formatSteps')).toBe(1)
  })

  it('state classes refuse to cancel a shipped order; a status string lets it through', () => {
    expect(peak(story('state', { cancelAt: 'shipped', useState: true }), 'badMoves')).toBe(0)
    expect(peak(story('state', { cancelAt: 'shipped', useState: false }), 'badMoves')).toBe(1)
    for (const useState of [true, false]) expect(peak(story('state', { cancelAt: 'paid', useState }), 'refunds')).toBe(1)
    expect(peak(story('state', { cancelAt: 'pending', useState: true }), 'refunds')).toBe(0)
  })

  it('commands undo as many steps as asked; direct calls keep no history', () => {
    for (const undos of [0, 1, 2, 3]) {
      const s = story('command', { undos, useCommand: true })
      expect(last(s, 'undone')).toBe(undos)
      expect(last(s, 'history')).toBe(3 - undos)
    }
    expect(peak(story('command', { undos: 2, useCommand: false }), 'history')).toBe(0)
  })

  it('one foreach plays every playlist; walking storage by hand needs three loops', () => {
    for (const storage of ['array', 'linked', 'folders']) {
      expect(last(story('iterator', { storage, useIterator: true }), 'visited')).toBe(5)
      expect(last(story('iterator', { storage, useIterator: true }), 'playerLoops')).toBe(1)
      expect(last(story('iterator', { storage, useIterator: false }), 'playerLoops')).toBe(3)
    }
  })

  it('an event reaches every subscriber and never needs Match edited; direct calls do', () => {
    for (const subscribers of [2, 3, 4]) {
      expect(last(story('observer', { subscribers, useEvents: true }), 'notified')).toBe(subscribers * 2 - 1)
      expect(last(story('observer', { subscribers, useEvents: true }), 'matchEdits')).toBe(0)
      expect(last(story('observer', { subscribers, useEvents: false }), 'matchEdits')).toBe(2)
    }
    expect(code('observer', { subscribers: 2, useEvents: true })).not.toContain('stats')
    expect(code('observer', { subscribers: 2, useEvents: true })).toContain('match.ScoreChanged -= app.Push;')
  })

  it('a chain stops at the handler that answers, and checks are only copied without it', () => {
    const want: Record<string, [number, number]> = { guest: [1, 401], flood: [2, 429], cached: [3, 200], fresh: [4, 200] }
    for (const [request, [handlers, status]] of Object.entries(want)) {
      for (const useChain of [true, false]) {
        const s = story('chain', { request, useChain })
        expect(last(s, 'handlers')).toBe(handlers)
        expect(last(s, 'httpStatus')).toBe(status)
        expect(last(s, 'copiedChecks')).toBe(useChain ? 0 : 2)
      }
    }
  })

  it('a mediator leaves no links between widgets and updates the same widgets', () => {
    for (const changed of ['country', 'coupon']) {
      const on = story('mediator', { changed, useMediator: true }), off = story('mediator', { changed, useMediator: false })
      expect(last(on, 'widgetLinks')).toBe(0)
      expect(last(off, 'widgetLinks')).toBe(4)
      expect(last(on, 'updated')).toBe(last(off, 'updated'))
    }
  })

  it('a memento restores every field; copying fields by hand forgets the gold', () => {
    for (const saves of [1, 2, 3]) {
      expect(last(story('memento', { saves, useMemento: true }), 'wrongFields')).toBe(0)
      expect(last(story('memento', { saves, useMemento: false }), 'wrongFields')).toBe(1)
      expect(last(story('memento', { saves, useMemento: true }), 'snapshots')).toBe(saves)
    }
    expect(last(story('memento', { saves: 2, useMemento: false }), 'publicSetters')).toBe(3)
  })

  it('a visitor visits all four nodes and adds operations without editing node classes', () => {
    for (const operation of ['words', 'html']) {
      expect(last(story('visitor', { operation, useVisitor: true }), 'nodesVisited')).toBe(4)
      expect(last(story('visitor', { operation, useVisitor: true }), 'classesEdited')).toBe(0)
      expect(last(story('visitor', { operation, useVisitor: false }), 'classesEdited')).toBe(5)
    }
  })

  it('the interpreter prices carts like the hand-written rule, and a rule change needs no deploy', () => {
    const want: Record<string, number> = { member: 135, guest: 150, bulk: 54 }
    for (const [cart, price] of Object.entries(want)) {
      const on = story('interpreter', { cart, useInterpreter: true }), off = story('interpreter', { cart, useInterpreter: false })
      expect(peak(off, 'price')).toBe(price)
      expect(on.find((x) => x.key.startsWith('price'))!.metrics.find((x) => x.id === 'price')!.n).toBe(price)
      expect(last(on, 'deploys')).toBe(0)
      expect(last(off, 'deploys')).toBe(1)
    }
  })
})
