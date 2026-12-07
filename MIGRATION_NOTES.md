# Execoder — Vercel → Cloudflare Workers migration notes

Repo: `Rahuletto/execoder` · Worker name: `execoder` · target branch: `main`

Scope: additive patches only. No Vercel settings, deployments, or projects were changed. No PR merge from this thread. Existing Next.js scripts, source, and config remain intact.

## What was added

- `cloudflare.config.ts` — Worker `execoder`, entrypoint `vinext/server/fetch-handler`, compatibility date `2026-12-07`, `ASSETS` binding and the generated `runWorkerFirst` asset rules.
- `vite.config.mts` — init-generated Vite config renamed from `.ts` to `.mts` because this repo has no `"type": "module"` field; the ESM-only `@cloudflare/vite-plugin` is loaded correctly as ESM while the tracked CommonJS `next.config.js` still works for `next build`.
- `package.json` — additive `*:vinext` scripts and vinext/Cloudflare dependencies. The init-added `"type": "module"` was removed because it broke the CommonJS `next.config.js`; `react`/`react-dom` were bumped to `^19.2.6` because vinext 1.4.7 imports `renderToReadableStream` from `react-dom/server` (React 18 cannot work on the Workers path). Type packages remain at v18 to avoid breaking a legacy `useRef()` call.
- `tsconfig.json` — added `.cloudflare/types` to `include`, plus a `compilerOptions.paths` entry mapping `cf/config` to `@cloudflare/config`'s public declaration file (the legacy `moduleResolution: "node"` cannot follow the package `exports` map).
- `next.config.js` — added an additive `headers()` method reproducing the four `/api/(.*)` CORS headers from `vercel.json` so the same behavior exists on the Worker/vinext surface and in local Next.js. The existing four redirects and all other options are unchanged.
- Three page files — six type-only casts changed from `lang as Languages` to `lang as Parameters<typeof loadLanguage>[0]` to match the installed `@uiw/codemirror-extensions-langs` typings. These are pre-existing source-level type errors; there is no runtime change.
- `.gitignore` — generated Cloudflare/vinext output ignores.

## Config behavior carried over

- Redirects (`/codeboard`, `/discord`, `/email`, `/support`) live in the unchanged `next.config.js`; vinext reads `next.config.js` natively, so they are preserved on the Worker path.
- The `/api/(.*)` CORS header set from `vercel.json` is now also expressed in `next.config.js` `headers()`, which vinext applies.
- `src/pages/api/compile.ts` and its `wandbox-api-updated/lib` dependency are tracked unchanged. `vinext` reports that the `webpack` key in `next.config.js` is ignored (it only disabled a `fs` fallback and enabled top-level await/layers for the Node build); the Workers build does not use webpack.

## Known gaps

- The API route calls an external compiler service through `wandbox-api-updated/lib`. Workerd only supports outbound network access through `fetch`/TCP sockets with the relevant compatibility flags; a raw Node `http(s)` client may not run unchanged. This is documented rather than removed or rewritten: the original source and Next.js build path are preserved. If the API needs to work on Workers, the next step is an additive fetch-based adapter.
- `next.config.js` continues to declare `swcMinify`, which Next 15.5.29 warns is unrecognized. It is pre-existing and left untouched.
- `vinext check` reports the `webpack` config option as unsupported/ignored (see above).

## Verification

Build, typecheck, lint, deploy and HTTP evidence is recorded in the shared batch result file `batch-b-next-simple-migration.md`, section `## execoder (Batch B child)`. Command logs live in `/mnt/buoy/marban/.cache/batch-b/execoder/logs/`.

## Live Worker verification (2026-12-07)

- Worker `execoder` deployed: https://execoder.marban.workers.dev (version `533c8bc2-bc26-49e4-91c2-974bc33abefb`).
- `GET /` returns HTTP 200; the four `/api/(.*)` CORS headers from `vercel.json` are present on `/api/compile` responses.
- `POST /api/compile` returns HTTP 500 on the Worker. Root cause confirmed in the vinext build log: `wandbox-api-updated/lib` imports Node built-ins (`https`, `fs`, `path`), which Vite externalizes for browser/Worker compatibility (`Module "https" has been externalized...`), so the Node-style HTTP client cannot run unchanged in workerd. The original route and dependency are preserved for the Next.js path; an additive fetch-based adapter would be the follow-up if the compile API must run on Workers.
