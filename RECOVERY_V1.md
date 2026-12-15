# RECOVERY V1.0 — production inventory
Evidence: workflow run 49481941936, job 152327318558, artifact 16850998702. Exact report: audit/discovery-v1.json.

17 same-origin requests: 11 HTTP 200, 6 HTTP 404. Five page URLs (four unique HTML documents), four JavaScript scripts, two stylesheets. /privacy-policy resolves to /terms#privacy (identical SHA256). Home loads site.js, face.js, field.js, hoy.js as classic deferred scripts; other documents load site.js. No import edges or framework marker matches were found in V1 heuristic scan. No map header/directive references were found; all six adjacent map paths returned 404. This is not an exhaustive proof of absent maps or framework code. External analytics beacon excluded.

Original stack hypothesis: traditional multi-page HTML/CSS/classic JavaScript. React/Vite migration is a separate inferred implementation, not original source recovery. AST profile is required before internal module attribution. Source code, runtime geometry and pixel parity not yet verified. No public deployment. Raw source contents not committed.

Next: AST profile with exact baseline hashes, map declarations and browser behavior; only then component transcription. Source names, data flow and private backend remain HOLD.
