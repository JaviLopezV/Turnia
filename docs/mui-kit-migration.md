# @jlopvil/mui-kit migration

## Scope and compatibility

This inventory covers authored UI under `app/`. The installed package is `@jlopvil/mui-kit@0.2.0`. Its peers are compatible with React 19.2, React DOM 19.2, MUI 7.3, MUI Icons 7.3, and Emotion 11.14 already used by this Next.js 16 project. Next.js is not a package peer.

Only the public `@jlopvil/mui-kit` root entrypoint is used. Its runtime import and the deduplication of React and MUI are verified after installation.

## Verified public API

- Foundation: `Button`, `IconButton`, `Surface`
- Forms: `TextField`, `SelectField`, `Checkbox`, `RadioGroup`
- Feedback: `Alert`, `Dialog`, `DialogTitle`, `DialogContent`, `DialogActions`
- Layout/content: `Container`, `Grid`, `Link`, `Stack`, `Typography`, `Section`
- Theme: `MyUiProvider`, `MyUiInitColorSchemeScript`, `createMyUiTheme`, storage keys, breakpoints, control sizes, motion, shape, spacing, z-index and public tokens
- Public component props and the `SemanticTone`, `ControlSize`, and `ResponsiveValue` types

`Alert`, `Checkbox`, `Container`, `Grid`, `Link`, `RadioGroup`, `Stack`, `TextField`, and `Typography` are transparent MUI reexports. `Button` preserves the MUI API and adds semantic tone/loading labelling. `IconButton` requires an accessible name.

## Inventory and migration order

Usage counts are JSX occurrences before the first migration. The table is ordered from lower to higher risk.

| Current component | @jlopvil/mui-kit equivalent | Classification | Usage count | Risk |
| --- | --- | --- | ---: | --- |
| MUI `Alert` | `Alert` | DIRECTLY_MIGRATABLE | 22 | Low |
| MUI `Checkbox` | `Checkbox` | DIRECTLY_MIGRATABLE | 2 | Low |
| MUI `Container` | `Container` | DIRECTLY_MIGRATABLE | 12 | Low |
| MUI `Grid` | `Grid` | DIRECTLY_MIGRATABLE | 0 | Low |
| MUI `Link` | `Link` | DIRECTLY_MIGRATABLE | 0 | Low |
| MUI `Stack` | `Stack` | DIRECTLY_MIGRATABLE | 102 | Low |
| MUI `TextField` | `TextField` | DIRECTLY_MIGRATABLE | 45 | Low |
| MUI `Typography` | `Typography` | DIRECTLY_MIGRATABLE | 126 | Low |
| MUI `Button` | Library `Button` | MIGRATABLE_WITH_ADAPTATION | 58 | Low–Medium |
| MUI `IconButton` | Library `IconButton` | MIGRATABLE_WITH_ADAPTATION | 7 | Medium |
| MUI dialog shell | Library dialog shell | MIGRATABLE_WITH_ADAPTATION | 1 | Medium |
| MUI `Select` + `MenuItem` | `SelectField` | MIGRATABLE_WITH_ADAPTATION | 9 | Medium |
| MUI `Paper` | `Surface` | MIGRATABLE_WITH_ADAPTATION | 20 | Medium |
| MUI `Box` | None | NO_EQUIVALENT | 123 | Medium |
| MUI `Chip`, `Divider`, `Tooltip`, `CircularProgress` | None | LIBRARY_GAP | 58 combined | Medium |
| `BoCard`, `BoTableCard` | `Surface` concept | MIGRATABLE_WITH_ADAPTATION | Shared wrappers | Medium–High |
| Authentication, bookings, calendar, admin and shell compositions | None | PROJECT_SPECIFIC | Multiple | High |

## First migration

The first batch changes imports for transparent reexports and compatible Button uses in Client Components. Server Components remain on direct MUI imports because the published root barrel eagerly imports client-only code without preserving a `"use client"` boundary. The locale switcher's polymorphic navigation buttons also remain on MUI because the library wrapper does not preserve their `component` and custom `locale` prop typing. The batch does not alter JSX, styling, theme/provider behavior, or business logic. IconButton, dialogs, selects and surfaces remain deferred because their library contracts require accessibility or composition review.

No local component is removed in this phase.

## Second-phase candidates

1. Add accessible names where needed and migrate `IconButton`.
2. Adopt the library dialog shell with title association checks.
3. Convert simple controlled selects to `SelectField`.
4. Evaluate `BoCard`, `BoTableCard` and plain Paper panels against `Surface`.
5. Assess `MyUiProvider` separately with theme and color-mode regression coverage.
