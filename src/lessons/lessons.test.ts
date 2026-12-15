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
  it('has unique ids, sequential numbers and 7 lessons in 2 chapters', () => {
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
    expect(lessons.map((l) => l.number)).toEqual(lessons.map((_, i) => i + 1))
    expect(lessons).toHaveLength(7)
    expect(chapters).toHaveLength(2)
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
        const named = sc.kind === 'route' ? sc.nodes : sc.kind === 'fleet' ? [sc.lb, ...sc.servers] : sc.kind === 'sequence' ? sc.actors : sc.kind === 'stack' ? sc.layers : []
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
})
