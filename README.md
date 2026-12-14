# NeverTwice · Silent Night Edition
**Fix today. Sleep tonight.** Every verified incident becomes a versioned, executable rule enforced on every build.
Hunter finds the same failure class elsewhere. The Immunity Challenge tests the frozen rule against a failure it has never seen.

VIDEO LINK - https://www.loom.com/share/12741f89473c4daeb8ea865c4ffd02cc

## The vault (integrity of the Immunity Challenge)
The held-out bug and the reference solutions are NOT in this repo, so agents can't see or copy them.
They live in `../nevertwice-vault` (or set `NT_VAULT=/path`). Only the human operator has it.
`demo:reference` is a fallback only; any use of it must be disclosed.

## Run it
```bash
npm install
npm run verify        # all 6 scenarios from a clean seeded copy → verify-report.json
npm run dev           # http://localhost:3000 (monitor) · /immunity (Holiday Readiness Report)
```

## Demo sequence (each step is a real command)
```bash
git init && git add -A && git commit -m "seeded: bugs present"
npm run hunter                     # FOUND health, cache, backup · theme not applicable
# --- Factory Droids repair + write NT-001 (or fallback: npm run demo:reference) ---
npm test && npm run gate           # all pass
git add -A && git commit -m "NT-001 learned"
npm run freeze                     # records rule version, hashes, commit SHA. Held-out not present.
npm run demo:holdout               # introduce the held-out failure AFTER freeze (from the vault)
git add -A && git commit -m "held-out introduced"
npm run challenge                  # original suite: MISSED · frozen rule: DETECTED · no false positive
npm run demo:break && npm run build   # gate fails, exit 1 → Vercel deploy blocked
```
`npm run demo:seed` resets to the starting state.

## What is real vs. what you wire up
- Real and tested here: the rule engine, gate, Hunter scanner, freeze, challenge, negative control, the build gate and the report page.
- `npm run hunter` is a local generic scanner (no bug-specific code). The Hunter **Droid** runs it and reviews the findings.
- Not yet connected: Vercel Board and Factory Workstreams (need your accounts). See prompts/ for the four Droids.
- Honest limits: the held-out module and contract were written by us after the rule was frozen. The rule has no code specific to it.
  Hunter parses code into an AST, so formatting doesn't matter (verified: one-line, multi-line, arrow, expression arrow).
  Its limits: it looks at each exported function's default outcome (final return / else-branch); it ignores outcomes named
  unknown/pending/stale/failed/down/error/… as non-success; a param named `now` is treated as a clock. Every finding is
  confirmed by executing the function. It is not full semantic analysis.
- Vercel keeps the last successful deployment live when a build fails. Run `demo:break` on a separate branch so the
  failed build is a preview deployment and production stays up.
