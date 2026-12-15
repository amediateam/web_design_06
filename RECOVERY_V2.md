# HOY FULL SOURCE RECOVERY V2.0 — static evidence and sampled reconstruction
Baseline: 050707bf324b0d3c28b3e4801f51a4eaba835bdc. V1 retained. Tested revision: 9004412de84ad8e5c407bfcfb08898af05c18ca7.
Run [49482874979](https://github.com/amediateam/web_design_06/actions/runs/49482874979), static job 152330442779 completed successfully. Earlier static run 49482824460 also succeeded; browser setup failed on Ubuntu 26.04 in the first two runs. Browser runner changed to Ubuntu 24.04. Browser job 152330442209 status at report generation: in_progress/pending. No completed browser result was available when the report was generated. Do not claim a browser pass.
## Evidence
- 11/11 original HTTP response SHA-256 matches (includes duplicate privacy route); 345 functions with body hashes, 529 scopes, 1330 bindings, 5942 references, 6202 static dependency edge records, 1600 call/new sites, 623 with lexical function candidates. 363 unresolved identifier references, including possible globals/builtins. Edges may repeat and are not a complete dynamic graph.
- 75 lifecycle call sites, 21 renderer API call sites, 18 animation/runtime track records; 2 shader literals, three detected uniforms. Shader source not redistributed.
- CSS: 629 rules, 2195 declarations, 16 keyframes, 28 media queries. HTML home: 44 SVG elements, 30 paths, 2 canvases, 39 img elements.
- 57 asset reference records / 36 unique URLs; 33 HTTP 200, 2 HTTP 301 directory candidates, 1 external analytics URL excluded. Resource list includes HTML/CSS/JS, not just media. 23 image responses (3 PNG, 4 AVIF, 16 JPEG). No raw media published.
## Independent TypeScript math
Initial oracle mismatches: clamp reversed bounds (726/1331), inout (3/11). Corrected numeric hypotheses and reran. saturate 11/11; clamp 1331/1331; lerp 1331/1331; smooth 11/11; inout 11/11; easeOut 11/11. Total 2706/2706; zero max absolute error on sampled finite inputs. Not exhaustive equivalence. smoothstep remains unverified. Candidate module not yet wired into visual prototype. Restricted AST evaluator does not execute original source.
## Gates
- SHA, static profile, six sampled math functions PASS_SAMPLED; media HTTP inventory PASS (bounded).
- Full source transcription, source/asset redistribution rights, dynamic call graph, actual shader equivalence, Face/Field rendering, camera and scroll motion parity HOLD.
- Browser status is recorded separately; smoke checks never imply pixel parity. Reduced-motion mode, external origins blocked, no non-GET/HEAD requests; no real device or production writes. Prototype Vite build and 3 tests passed in the pinned browser job before browser execution.
- No deployment or merge to main. Original source remains separate; independent prototype is not original recovery.
