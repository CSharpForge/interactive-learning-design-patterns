/** What each lesson is based on: book chapters first, then at most one official page to check it online. */
export interface Source { label: string; url: string }
/** Chapters by number; appendices by letter (DeepDive labels them "Appendix A"). */
export interface Book { title: string; authors: string; edition?: string; year: number; url: string; chapters: Record<number | string, string> }
/** A chapter of a book; `url` points at that chapter when it is free to read online. */
export interface Reading { book: keyof typeof BOOKS; chapter: number | string; url?: string }

/**
 * Chapter titles are copied from each publisher's table of contents (checked 2026-12-15):
 * GoF from InformIT (Pearson) and O'Reilly, Head First from O'Reilly.
 */
export const BOOKS = {
  gof: { title: "Design Patterns: Elements of Reusable Object-Oriented Software", authors: "Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides", year: 1994, url: "https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610",
    chapters: { 1: "Introduction", 2: "A Case Study: Designing a Document Editor", 3: "Creational Patterns", 4: "Structural Patterns", 5: "Behavioral Patterns", 6: "Conclusion" } },
  hf: { title: "Head First Design Patterns", authors: "Eric Freeman, Elisabeth Robson", edition: "2nd edition", year: 2020, url: "https://www.oreilly.com/library/view/head-first-design/9781492077992/",
    chapters: {
      1: "Welcome to Design Patterns: Intro to Design Patterns",
      2: "Keeping your Objects in the Know: The Observer Pattern",
      3: "Decorating Objects: The Decorator Pattern",
      4: "Baking with OO Goodness: The Factory Pattern",
      5: "One-of-a-Kind Objects: The Singleton Pattern",
      6: "Encapsulating Invocation: The Command Pattern",
      7: "Being Adaptive: The Adapter and Facade Patterns",
      8: "Encapsulating Algorithms: The Template Method Pattern",
      9: "Well-Managed Collections: The Iterator and Composite Patterns",
      10: "The State of Things: The State Pattern",
      11: "Controlling Object Access: The Proxy Pattern",
      12: "Patterns of Patterns: Compound Patterns",
      13: "Patterns in the Real World: Better Living with Patterns",
      A: "Leftover Patterns",
    } },
} satisfies Record<string, Book>

export const READING: Record<string, Reading[]> = {
  'interface': [{ book: 'hf', chapter: 1 }, { book: 'gof', chapter: 1 }],
  'composition': [{ book: 'hf', chapter: 1 }, { book: 'gof', chapter: 1 }],
  'factory-method': [{ book: 'gof', chapter: 3 }, { book: 'hf', chapter: 4 }],
  // The publisher's free excerpt of this pattern from the book.
  'abstract-factory': [{ book: 'gof', chapter: 3, url: "https://www.informit.com/articles/article.aspx?p=1398599" }, { book: 'hf', chapter: 4 }],
  'builder': [{ book: 'gof', chapter: 3 }, { book: 'hf', chapter: 'A' }],
  'prototype': [{ book: 'gof', chapter: 3 }, { book: 'hf', chapter: 'A' }],
  'singleton': [{ book: 'gof', chapter: 3 }, { book: 'hf', chapter: 5 }],
  // Chapter 4 placement: the free Adapter excerpt (structural) cites Bridge (151), Decorator (175) and Proxy (207), and the
  // Chain of Responsibility excerpt (chapter 5) cites Composite (163); all sit between Adapter and chapter 5.
  'adapter': [{ book: 'gof', chapter: 4, url: "https://www.informit.com/articles/article.aspx?p=1398600" }, { book: 'hf', chapter: 7 }],
  'bridge': [{ book: 'gof', chapter: 4 }, { book: 'hf', chapter: 'A' }],
  'composite': [{ book: 'gof', chapter: 4 }, { book: 'hf', chapter: 9 }],
  'decorator': [{ book: 'gof', chapter: 4 }, { book: 'hf', chapter: 3 }],
  // Facade and Flyweight: no source we could reach shows their Design Patterns chapter, so only Head First is listed.
  'facade': [{ book: 'hf', chapter: 7 }],
  'flyweight': [{ book: 'hf', chapter: 'A' }],
  'proxy': [{ book: 'gof', chapter: 4 }, { book: 'hf', chapter: 11 }],
  // Behavioural patterns: only Chain of Responsibility's place in Design Patterns chapter 5 is confirmed (its free
  // excerpt); no source we could reach lists the others' chapter, so they cite Head First alone.
  'strategy': [{ book: 'hf', chapter: 1 }],
  'template-method': [{ book: 'hf', chapter: 8 }],
  'state': [{ book: 'hf', chapter: 10 }],
  'command': [{ book: 'hf', chapter: 6 }],
  'iterator': [{ book: 'hf', chapter: 9 }],
  'observer': [{ book: 'hf', chapter: 2 }],
  // The publisher's free excerpt of this pattern from the book.
  'chain': [{ book: 'gof', chapter: 5, url: "https://www.informit.com/articles/article.aspx?p=1398601" }, { book: 'hf', chapter: 'A' }],
  'mediator': [{ book: 'hf', chapter: 'A' }],
  'memento': [{ book: 'hf', chapter: 'A' }],
  'visitor': [{ book: 'hf', chapter: 'A' }],
  'interpreter': [{ book: 'hf', chapter: 'A' }],
}

/** Lessons no book on the list covers, and why; they rest on their official page instead. */
export const WITHOUT_BOOK: Record<string, string> = {}

/** At most one official page per lesson, so a reader without the books can still check the C# side. */
export const SOURCES: Record<string, Source[]> = {
  'interface': [{ label: "Microsoft Learn: Interfaces - define behavior for multiple types", url: "https://learn.microsoft.com/dotnet/csharp/fundamentals/types/interfaces" }],
  'prototype': [{ label: "Microsoft Learn: Object.MemberwiseClone method", url: "https://learn.microsoft.com/dotnet/api/system.object.memberwiseclone" }],
  'singleton': [{ label: "Microsoft Learn: Lazy initialization", url: "https://learn.microsoft.com/dotnet/framework/performance/lazy-initialization" }],
  'decorator': [{ label: "Microsoft Learn: Compose streams", url: "https://learn.microsoft.com/dotnet/standard/io/composing-streams" }],
  'strategy': [{ label: "Microsoft Learn: IComparer<T> interface", url: "https://learn.microsoft.com/dotnet/api/system.collections.generic.icomparer-1" }],
  'iterator': [{ label: "Microsoft Learn: Iterators", url: "https://learn.microsoft.com/dotnet/csharp/iterators" }],
  'observer': [{ label: "Microsoft Learn: Handle and raise events", url: "https://learn.microsoft.com/dotnet/standard/events/" }],
  'chain': [{ label: "Microsoft Learn: ASP.NET Core middleware", url: "https://learn.microsoft.com/aspnet/core/fundamentals/middleware/" }],
}
