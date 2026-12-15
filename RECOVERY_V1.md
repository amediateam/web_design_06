# RECOVERY V1.0 — AST and source inventory

Evidence: [discovery run 49481941936](https://github.com/amediateam/web_design_06/actions/runs/49481941936), [AST run 49482126696](https://github.com/amediateam/web_design_06/actions/runs/49482126696), AST job 152327939808. Artifacts: [{"id":16850679072,"name":"ast-profile"}]. Both workflows completed successfully. Exact HTTP report: audit/discovery-v1.json. AST log summary: audit/ast-summary-v1.json (named function list and call/selector summaries are capped by the profiler; the Actions artifact contains the complete profile).

## Findings
17 HTTP requests: 11 HTTP 200, 6 HTTP 404; 5 route requests, 4 unique HTML documents, 4 classic JavaScript files, 2 CSS files. Privacy route redirects to /terms#privacy. No source-map headers/directives found in the inspected assets. Adjacent maps all 404. No evidence of React, Vite, React Router, Webpack, or ES module chunks in this production snapshot. All four scripts parsed as classic script and matched discovery SHA-256. No ImportDeclaration, ImportExpression or exports detected by Acorn. 345 syntactic function nodes, not 345 independent modules. 2318 physical line counts including trailing newline convention.

| Original | Lines | Functions | Proposed neutral target (NOT transcribed) |
| --- | ---: | ---: | --- |
| site.js | 43 | 9 | shared DOM, layout/scroll helpers |
| face.js | 378 | 41 | face seed, shapes, eyes, animation |
| field.js | 435 | 47 | math, CPU/GPU drawing, field lifecycle |
| hoy.js | 1462 | 248 | scene sampling, motion, narrative tracks, desktop/mobile demo |

Confirmed globals: window.HoyFace (face.js line 364), window.HoyField (field.js line 433). Example symbols: fnv, draws, cutTo, inCircle, alongCircle, features, eyes, blink; saturate, smoothstep, onGPU, onCPU, mount, tick, wake, resize, lost, restored, destroy; stateAt, sampled, spring, toLab, buildCrowd, camera, voice, noteTrack, screenTrack, finderTrack. Roles inferred from names only; exact math, call graph, dependencies, lifecycle, visual geometry and behavior remain HOLD. Event report may include 'null' for dynamic event type; this is not a literal event named null. No private API or backend reconstruction.

## Implemented
- Evidence scripts and reports.
- prototype/ is independent React + Vite scaffold, with 5 public route mappings, lazy-loaded page components, local demo states, scroll hook and tests. Not a transcription of original. No original artwork or legal text copied. No live transactions or real device APIs.
- scripts/capture.py: optional local-only baseline capture of authorized HTML, CSS, JS. Does not capture media or execute any code. Files are ignored by Git.
- No public deployment. No merge to main beyond initialization.

## Gates
Discovery PASS (bounded scope); AST syntax/byte match PASS; maps NOT_FOUND (bounded scope); source transcription HOLD; source rights/redistribution HOLD; exact dependency and runtime graph HOLD; visual parity NOT_RUN; prototype build/test tracked separately in Actions. Original native app out of scope.
