# Design Patterns, interactive

Short, visual lessons on the classic design patterns, in English and Arabic. Each lesson tells a
small story in an animated diagram, with a C# listing whose lines light up as the story plays.
Change a choice (a shallow or deep copy, a thread-safe singleton or not...) and watch the design
hold up, or break.

**[Try it live →](https://design-patterns.visualizedalgorithms.org)**

![First lesson of Design Patterns, interactive: an interactive diagram next to step-by-step notes and C# code](docs/screenshot-lesson.png)

## What you'll learn

**1. Why patterns**

1. Program to an interface
2. Prefer composition over inheritance

**2. Creating objects**

3. Factory Method
4. Abstract Factory
5. Builder
6. Prototype
7. Singleton

**3. Composing objects**

8. Adapter
9. Bridge
10. Composite
11. Decorator
12. Facade
13. Flyweight
14. Proxy

**4. Choosing behaviour**

15. Strategy
16. Template Method
17. State
18. Command
19. Iterator

**5. Objects working together**

20. Observer
21. Chain of Responsibility
22. Mediator
23. Memento
24. Visitor
25. Interpreter

![Course overview](docs/screenshot-overview.png)

## Based on books

Every lesson is based on chapters of *Design Patterns: Elements of Reusable Object-Oriented
Software* (Gamma, Helm, Johnson, Vlissides) and *Head First Design Patterns* (Freeman, Robson,
2nd edition), described in our own words, plus at most one official web page to check it
(see `src/lessons/sources.ts`). Facade, Flyweight and the behavioural patterns other than Chain of Responsibility cite Head First only:
no source we could check shows their chapter in *Design Patterns*.

## Stack

React, TypeScript and Vite. Tests with Vitest, linting with ESLint, translations with i18next.
Lessons are data: a story generator, a C# snippet (`src/lessons/code`) and a text file per
language (`src/lessons/text`).

## Develop

```bash
npm install
npm run dev        # local dev server
npm run typecheck && npm run lint && npm test
npm run check:cs   # compiles every C# snippet (needs the .NET 10 SDK)
npm run build      # static site in dist/
```

## Docker

```bash
docker build -t interactive-learning-design-patterns .
docker run --rm -p 8080:80 interactive-learning-design-patterns
```

## Notes

The teaching approach (one topic per app, short step-by-step lessons with a visual that
responds to you) is inspired by the interactive learning apps of
[Dilum Sanjaya](https://dilum.dev). All lessons, diagrams, code and styling here are original.

## License

[MIT](LICENSE). Free and open source.
