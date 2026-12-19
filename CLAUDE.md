# design-patterns — Design Patterns, interactive

Follows the standard in `../CLAUDE.md` (same approach as the Dilum Sanjaya style:
one topic, short visual lessons, original content). Only app-specific notes live here.

- Topic: design patterns. Live at https://design-patterns.visualizedalgorithms.org. Route topic id: `design-patterns`.
- Accent color: red (`--accent` in `src/styles/tokens.css`, light + dark values). Keep it apart from the
  "failing" red (`--bad`) in scenes: failures should still read as warnings.
- Languages: English (source) and Arabic (RTL). The Arabic should be reviewed by a native speaker.
- All 25 lessons are numbered up front and shipped in three waves, all live since 2026-12-15 (numbers never change: progress is saved by number):
  1. Why patterns (1-2): program to an interface (notifier select + interface toggle), composition over inheritance
     (approach select + features slider).
  2. Creating objects (3-7): Factory Method (format), Abstract Factory (kit + kit toggle), Builder (3 toggles),
     Prototype (shallow/deep), Singleton (thread-safe toggle).
  3. Composing objects (8-14, wave 2): Adapter, Bridge, Composite (new `tree` scene), Decorator (stack of streams),
     Facade, Flyweight, Proxy. Facade and Flyweight cite Head First only (their GoF chapter could not be verified).
  4. Choosing behaviour (15-19, wave 3a): Strategy (IComparer leaderboard), Template Method (importers), State (order
     lifecycle), Command (editor undo, stack scene), Iterator (playlists, yield return).
  5. Objects working together (20-25, wave 3b): Observer (C# event, live score), Chain of Responsibility (request
     handlers, like ASP.NET Core middleware), Mediator (checkout form), Memento (game saves, stack scene), Visitor (document
     tree), Interpreter (discount rule parsed into a tree).
  Behavioural lessons cite Head First only, except Chain of Responsibility (GoF ch. 5 is confirmed by its free excerpt):
  no reachable source lists which chapter holds the other behavioural patterns.
- Code panel: every lesson has `code: { lang: 'C#', source(params) }` (snippets in `src/lessons/code/*.cs`, imported
  with `?raw`), and each step may set `lines` (1-based) to light up. Find line numbers with `lineNos()` in
  `helpers.ts`, never hard-code them. Tests check every highlighted line exists.
- `npm run check:cs` compiles every snippet with the .NET 10 SDK (warnings as errors). Run it after editing a snippet.
- Scenes used: `SequenceScene` (calls between objects), `FleetScene` (one object and its parts), `RouteScene` (builder steps),
  `StackScene` (Decorator streams), `TreeScene` (Composite; new in wave 2, synced to the other apps but cicd).
- Arabic code chips: `chips.code` in `ar.json` wraps the code in U+2066 ... U+2069 (left-to-right isolate) so `Size()` does not
  render as `()Size`. Keep it when adding RTL locales.
- Adding a lesson: write its story in `src/lessons/<chapter>.ts`, register it in `src/lessons/index.ts`,
  add `lessons/text/<id>.en.json` and `.ar.json`. `npm test` tells you exactly which keys are missing.
- Lint is ESLint on purpose: `oxlint` crashes on CPUs without AVX2. TypeScript is pinned to 6.0.x
  because typescript-eslint does not support 7 yet.
- Deploy: `./deploy.sh` (CI builds the image, the shared script in CSharpForge/app-deploy runs container `ila-design-patterns` on 192.168.0.200 behind NPM; `--rollback`, `--status`). Runbook: `../CLAUDE.md`.

## Books
Lessons are based on: Design Patterns (Gamma, Helm, Johnson, Vlissides, 1994) and Head First Design Patterns
(Freeman, Robson, 2nd ed., 2020). Head First covers Builder and Prototype in Appendix A ("Leftover Patterns"),
so `READING` chapters can be letters. See `src/lessons/sources.ts` and the parent CLAUDE.md, "Books first".
