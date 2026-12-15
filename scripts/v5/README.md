# V5 offline intake
Python 3.11+ standard library only. Inputs must be authorized local copies. Scan an explicit directory, ZIP or individual files; never download. Example:
`python3 scripts/v5/intake.py /path/to/authorized.zip --require`
To explicitly stage all four exact baseline matches in a NEW ignored directory:
`python3 scripts/v5/intake.py /path/to/authorized.zip --stage evidence/v5/verified-source --require`
Then use the existing offline AST oracle with `--source=evidence/v5/verified-source`. Never commit raw originals or upload them as public CI artifacts. A matching hash proves bytes, not redistribution rights. The tool emits metadata only and does not execute source. No raw source is staged by default. Unknown or missing input stays HOLD.
Timeline analysis uses only historical V3 measurements. The shared translation at mobile scroll 8291 is evidence of a geometry difference; it does not identify the cause. Future authorized replay must record monotonic timestamps, frame phase, logical scene state, DPR, all bounding rects, and compare deterministic same-state frames before claiming shader or camera divergence.
