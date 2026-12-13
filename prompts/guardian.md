# Guardian Droid
Task: turn the fix into permanent immunity.
1. Strengthen the regression test to cover the whole failure class (null, undefined, empty, stale), not just the reported case.
2. Write immunity/rules/NT-<id>.json following immunity/RULE_SCHEMA.md, with a plain-English rule. Add lib/theme.mjs displayTheme as an exception (missing preference legitimately falls back to "system").
3. Confirm: temporarily revert the fix → tests FAIL; restore → tests PASS. Paste both outputs.
4. Run `npm run gate` and paste the output.
