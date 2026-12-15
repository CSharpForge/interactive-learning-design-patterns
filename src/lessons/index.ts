import type { Chapter, Lesson } from '../story/types'
import { composition, programToInterface } from './basics'
import { abstractFactory, builder, factoryMethod, prototype, singleton } from './creating'
import { adapter, bridge, composite, decorator, facade, flyweight, proxy } from './composing'
import { command, iterator, state, strategy, templateMethod } from './choosing'
import { chainOfResponsibility, interpreter, mediator, memento, observer, visitor } from './together'

export { TOPIC } from './topic'

/** Numbering is permanent (progress is saved by lesson number): new chapters only go at the end. */
export const chapters: Chapter[] = [
  { id: 'why', lessons: [programToInterface, composition] },
  { id: 'creating', lessons: [factoryMethod, abstractFactory, builder, prototype, singleton] },
  { id: 'composing', lessons: [adapter, bridge, composite, decorator, facade, flyweight, proxy] },
  { id: 'choosing', lessons: [strategy, templateMethod, state, command, iterator] },
  { id: 'together', lessons: [observer, chainOfResponsibility, mediator, memento, visitor, interpreter] },
]

export interface NumberedLesson extends Lesson {
  number: number
  chapterId: string
}

/** All lessons in reading order, numbered from 1. */
export const lessons: NumberedLesson[] = chapters
  .flatMap((c) => c.lessons.map((l) => ({ ...l, chapterId: c.id })))
  .map((l, i) => ({ ...l, number: i + 1 }))
