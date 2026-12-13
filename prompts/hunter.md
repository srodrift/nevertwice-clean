# Hunter Droid
Failure class from the Guardian's rule (e.g. NT-001: "absence of evidence treated as success").
1. Run `npm run hunter`. It scans lib/ and confirms each finding by executing the function with its evidence removed. Paste its output.
2. Review each FOUND item yourself. For each confirmed one: smallest fix + add it to the rule's `scope` in immunity/rules/NT-001.json with "origin": "Hunter finding".
3. Do not create or touch challenge/. Never add a case-specific check to immunity/engine.mjs.
4. Run `npm run hunter` again (expect 0 confirmed) and `npm run gate` (expect all PASS). Post both outputs to the Board thread.
