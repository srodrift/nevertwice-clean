# Immunity rule schema (immunity/rules/NT-<id>.json)

The engine (immunity/engine.mjs) runs the check named in `check` against every `scope` entry.
Currently supported check: `absence-not-success` — removes / nulls / stales each `evidence` field of `valid`;
if the function still returns a value in `positive`, that is a violation. `valid` must itself produce a positive
value (happy path must still work).

Neutral example (NOT a real rule in this repo):
```json
{
  "id": "NT-900",
  "version": 1,
  "title": "Short name of the learned lesson",
  "rule": "Plain-English invariant.",
  "incident": "What was reported, and where (Board task id).",
  "failureClass": "one-line failure class",
  "check": "absence-not-success",
  "scope": [
    { "module": "lib/example.mjs", "export": "exampleStatus", "origin": "original incident",
      "positive": ["ok"], "valid": { "signal": { "seenAt": 1699999999000 }, "now": 1700000000000 },
      "evidence": ["signal", "signal.seenAt"], "stale": { "signal.seenAt": 1699990000000 } }
  ],
  "exceptions": [
    { "module": "lib/other.mjs", "export": "otherDefault", "reason": "Why absence is legitimate here.",
      "control": { "input": {}, "expected": "default" } }
  ]
}
```
Run `npm run gate` to execute every rule. Exit 1 = violation = build fails.
