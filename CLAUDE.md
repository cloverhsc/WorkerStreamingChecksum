# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm start` — run dev server at `http://localhost:4200/` (alias for `ng serve`, defaults to development configuration)
- `npm run build` — production build (output in `dist/`, default configuration is `production`)
- `npm run watch` — incremental development build
- `npm test` — run unit tests with **Vitest** (not Karma/Jasmine)
  - Run a single test file: `npx ng test --test-file src/app/app.spec.ts` (or pass Vitest args after `--`)
- `npx ng generate component <name>` — scaffold a new component (use `ng generate --help` for other schematics)

Package manager is pinned to `npm@11.12.1` via `packageManager` in `package.json`.

## Architecture

Angular **21** application bootstrapped in standalone mode — there is no root `NgModule`.

- `src/main.ts` calls `bootstrapApplication(App, appConfig)`.
- `src/app/app.config.ts` provides app-wide dependencies (`provideRouter`, `provideBrowserGlobalErrorListeners`). Add new global providers here.
- `src/app/app.routes.ts` holds the `Routes` array (currently empty). Route children and lazy imports go here.
- Components are **standalone** — declare dependencies in the component's `imports: [...]` array, not a module.
- Uses the modern **signals** API (`signal(...)` in `App`). Prefer signals over `BehaviorSubject`/`@Input()` getters for new reactive state.

### File naming convention

This project uses the Angular 21 convention **without** the `.component.` infix:
- `app.ts` / `app.html` / `app.css` / `app.spec.ts`
- `home/home.ts`, `home/home.html`, etc.

Class names are bare (`App`, `Home`) — no `Component` suffix. Follow this convention when creating new files.

### Component prefix

Selectors use the `app` prefix (e.g., `app-root`, `app-home`) — configured in `angular.json` under `projects.cksum.prefix`.

## TypeScript & template strictness

`tsconfig.json` enables strict checks that new code must satisfy:
- `strict`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`
- `angularCompilerOptions.strictTemplates` + `strictInjectionParameters` + `strictInputAccessModifiers`

Index-signature access must use bracket notation (`obj['key']`), and `override` must be explicit on overriding members.

## Formatting

Prettier config lives inline in `package.json`:
- `printWidth: 100`, `singleQuote: true`
- `*.html` uses the `angular` parser — keep this in mind when formatting templates.

## Styling

`bootstrap@5.3.8` is a runtime dependency but is **not yet wired into** `angular.json` `styles` or imported in `src/styles.css`. If using Bootstrap, add `"node_modules/bootstrap/dist/css/bootstrap.min.css"` to the `styles` array in `angular.json`.

## Testing

Test runner is **Vitest** via `@angular/build:unit-test` (see `angular.json` → `architect.test.builder`), with `jsdom` as the DOM environment. Test files use the `*.spec.ts` suffix and the Jasmine-compatible `describe`/`it`/`expect` API exposed by Vitest.
