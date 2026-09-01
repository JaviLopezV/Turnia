# @jlopvil/mui-kit gaps

## Next.js React Server Components boundary

### Current project requirement

Next.js Server Components render shared typography, layout and buttons while fetching data and translations on the server.

### Current library API

The published root entrypoint eagerly imports a component chunk containing `React.createContext` for Dialog. The built files do not preserve a `"use client"` directive, so importing any root export from a Server Component evaluates client-only code under React Server.

### Missing API

React Server Components-safe entrypoints or preserved client boundaries in the published package.

### Proposed solution

Preserve `"use client"` in client component entrypoints and avoid an eager root barrel that evaluates every component. Verify the published package with a Next.js App Router server-component fixture. Until a corrected version is published, Server Components must retain direct MUI imports.

## Button polymorphic component typing

### Current project requirement

The locale switcher renders Button through the project's localized Link component and passes its custom `locale` prop.

### Current library API

Button wraps MUI Button with a fixed `HTMLButtonElement` ref and its exported props do not infer custom props from the `component` value.

### Missing API

MUI-compatible polymorphic component typing for custom link components.

### Proposed solution

Preserve MUI's overridable component type map in the public Button contract while retaining `tone` and `loadingLabel`. Until then, keep polymorphic navigation buttons as direct MUI imports.

## Box

### Current project requirement

The application uses Box extensively for polymorphic responsive layout, calendar positioning, page shells and semantic containers.

### Current library API

Box is used internally by Section but is not exported. Section always renders a section and adds vertical spacing.

### Missing API

A neutral polymorphic layout primitive with the MUI system API.

### Proposed solution

Reexport MUI Box from the public root, following the existing transparent-reexport policy.

## Feedback and utility primitives

### Current project requirement

The UI repeatedly uses Chip, Divider, Tooltip, CircularProgress and Snackbar in admin, authentication and booking flows.

### Current library API

Alert and the dialog shell cover only part of the feedback layer; the listed primitives are not public.

### Missing API

Shared import paths and, where justified, theme-governed defaults for recurring utility UI.

### Proposed solution

Audit the same primitives across consumers and transparently reexport those with meaningful shared theme defaults. A loader abstraction should include an accessible status contract instead of simply wrapping CircularProgress.

## Surface and existing Paper wrappers

### Current project requirement

`BoCard`, `BoTableCard` and other panels accept the full Paper API, arbitrary responsive padding and merged `sx`. Table cards also own header and empty-state composition.

### Current library API

Surface provides plain, outlined, elevated and glass treatments with fixed padding presets.

### Missing API

The current padding presets and composition do not directly cover all existing Paper wrappers without changing layout or retaining substantial project-specific behavior.

### Proposed solution

Keep table/empty-state composition in the project. Evaluate a strongly typed Surface-based implementation after shared padding needs are confirmed; do not move admin-specific content into the library.

## IconButton accessibility migration

### Current project requirement

Most icon buttons already carry translated accessible names, but the project needs a complete accessibility audit before enforcing the contract globally.

### Current library API

IconButton requires either `aria-label` or `aria-labelledby` at compile time and guarantees a 44px minimum target.

### Missing API

No API is missing; project usage must first satisfy the stronger existing contract.

### Proposed solution

Add translated accessible names to any remaining call sites and migrate IconButton as a dedicated second-phase batch.
