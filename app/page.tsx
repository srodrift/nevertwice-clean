import { computeStatus } from "@/lib/health.mjs";
import { cacheState } from "@/lib/cache.mjs";
import { backupStatus } from "@/lib/backup.mjs";
import { computeStatus as seedHealth } from "@/demo/seed/health.mjs";
import { cacheState as seedCache } from "@/demo/seed/cache.mjs";
import { backupStatus as seedBackup } from "@/demo/seed/backup.mjs";
import { fleet } from "@/lib/fleet";
import { evidence, POSITIVE } from "@/lib/evidence";
import { Tree, Walkthrough, type Ornament, type Step } from "./scene";
import { RECORDED as R } from "@/lib/recorded";
import { TryIt } from "./tryit";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { Robot } from "./workshop";
import { FactoryFloor } from "./floor";
export const dynamic = "force-static";

type Row = { name: string; evidence: string; before: string; after: string; proven: boolean };
function rows(now: number): Row[] {
  const w: Row[] = fleet(now).map(s => ({
    name: s.name,
    evidence: s.worker === null ? "worker disconnected"
      : s.worker.error ? `error: ${s.worker.error}`
      : `last heartbeat ${Math.round((now - (s.worker.lastHeartbeat ?? now)) / 1000)}s ago`,
    before: seedHealth({ worker: s.worker as any, now }), after: computeStatus({ worker: s.worker as any, now }),
    proven: !!s.worker && !s.worker.error && typeof s.worker.lastHeartbeat === "number" && now - s.worker.lastHeartbeat <= 30_000,
  }));
  return [...w,
    { name: "pricing-cache", evidence: "no cache entry loaded", before: seedCache({ entry: null, now }), after: cacheState({ entry: null, now }), proven: false },
    { name: "nightly-backup", evidence: "backup record missing", before: seedBackup({ job: null }), after: backupStatus({ job: null }), proven: false }];
}

export default function Home() {
  const now = Date.now();
  const r = rows(now);
  // A "lie" = a success status with no fresh evidence behind it.
  const lies = (side: "before" | "after") => r.filter(x => POSITIVE.has(x[side]) && !x.proven).length;
  const { rules, gate, challenge: ch, frozen } = evidence();
  const scope = rules.flatMap((x: any) => x.scope ?? []);
  const hunterFound = scope.filter((s: any) => /hunter/i.test(s.origin ?? "")).length;
  const ran = ch?.status === "ran";
  const palette = ["#c8423b", "#d9a640", "#3f7fc9", "#2f8a5f"];
  const ornaments: Ornament[] = [
    ...scope.map((s: any, i: number) => {
      const g = gate?.report?.find((x: any) => !x.exception && x.target === `${s.module}#${s.export}`);
      return { module: s.module, fn: s.export, origin: s.origin, claim: s.positive?.[0], ok: !!g?.ok, probes: g?.mutations?.length ?? 0, color: palette[i % 4] };
    }),
    ...rules.flatMap((x: any) => x.exceptions ?? []).map((e: any) => {
      const g = gate?.report?.find((x: any) => x.exception && x.target === `${e.module}#${e.export}`);
      return { module: e.module, fn: e.export, origin: "exception", claim: "", ok: !!g?.ok, probes: 0, color: "#e9e4d8", exception: true, output: g?.output ?? e.control?.expected };
    }),
  ];
  const steps: Step[] = [
    { kicker: "Incident", title: "A monitor that said “healthy” about a dead worker",
      body: "report-worker was disconnected, yet the service monitor showed it healthy. The incident was filed and claimed on Vercel Board.",
      proof: [`Vercel Board task ${R.boardTask}`, `Original code (commit ${R.commits.seeded.sha}) showed ${lies("before")} false “all clear” signals`] },
    { kicker: "Four roles", title: "One Factory Droid, four engineering roles",
      body: "Detective reproduced it with a failing test. Surgeon made the smallest fix. Guardian wrote rule NT-001 and proved the gate fails without the fix. Hunter searched for the same failure elsewhere.",
      proof: [R.model, R.pr, "The test was strengthened, never weakened"] },
    { kicker: "Hunter", title: `Hunter found ${hunterFound} more bugs of the same kind`,
      body: "The pricing cache said “fresh” with no data, and the nightly backup said “confirmed” with no record. Both were fixed and added to the rule.",
      proof: scope.filter((x: any) => /hunter/i.test(x.origin ?? "")).map((x: any) => `${x.module}: said “${x.positive?.[0]}” with no evidence → fixed and protected`) },
    { kicker: "Frozen rule", title: "The lesson became an executable rule, then it was frozen",
      body: `Rule ${rules[0]?.id ?? "NT-001"} now guards ${scope.length} modules on every build. Before the challenge, its fingerprint and commit were recorded.`,
      proof: [`Frozen at commit ${(frozen?.commit ?? "").slice(0, 7)} · held-out failure present at freeze: ${frozen?.holdoutPresentAtFreeze ? "yes" : "no"}`, `Rule and engine fingerprints since freeze: ${ran && ch.rulesUnchangedSinceFreeze ? "unchanged" : "not verified"}`] },
    { kicker: "Unseen test", title: ran && ch.neverTwice.detected ? "The frozen rule caught a failure it had never seen" : "Held-out challenge",
      body: ran ? `A new payment module, added after the freeze, ${ch.holdout?.description?.replace(/^A /, "where a ").replace(/\.$/, "")}.` : "Not run yet.",
      proof: ran ? [`Original test suite (${ch.originalSuite.pass} passing): ${ch.originalSuite.caught ? "caught" : "missed"}`, `Frozen rule: ${ch.neverTwice.detected ? "detected" : "missed"}`, `Correct version of the module: ${ch.negativeControl.falsePositive ? "false alarm" : "no false alarm"}`] : [] },
    { kicker: "Rejected deploy", title: "Vercel refused to ship the bug again",
      body: "The original bug was reintroduced on a separate branch. Vercel’s build failed, and production kept serving the verified version.",
      proof: [`Preview ${R.commits.regression.sha} on ${R.commits.regression.branch}: ${R.commits.regression.status}`, `Production ${R.commits.holdout.sha}: ${R.commits.holdout.status}, unaffected`] },
  ];
  const engineSrc = fs.readFileSync(path.join(process.cwd(), "immunity/engine.mjs"), "utf8");
  const engineHash = crypto.createHash("sha256").update(engineSrc).digest("hex");
  const muts = ran ? ch.neverTwice.details.flatMap((d: any) => d.mutations).filter((m: any) => m.violation) : [];

  return (<>
    <header className="hero">
      <div className="heroText">
        <span className="kicker">Vercel × Factory · Sleigh the Backlog</span>
        <h1>Not a creature was stirring.<br /><em>Not even a bug.</em></h1>
        <p className="core">AI writes the code.<br /><em>NeverTwice remembers the consequences.</em></p>
        <p className="lede">Turn reported software failures into lasting, executable protection against related bugs.</p>
        <p className="tagline">Fix today. Sleep tonight.</p>
        <div className="cta"><a className="btn primary" href="#try">Try it yourself</a><a className="btn" href="#experience">Experience NeverTwice</a></div>
        <p className="who"><b>Built today for</b> engineering teams shipping AI-generated code. <span>Vision: vibe coders, product managers, founders and autonomous agents.</span></p>
      </div>
      <Tree ornaments={ornaments} />
    </header>

    <div className="numbers">
      <div><b className="cran">{lies("before")}</b><span>false “all clear” signals in the original code</span></div>
      <div><b className="gold">{scope.length}</b><span>modules protected by {rules.length} learned rule{rules.length === 1 ? "" : "s"}</span></div>
      <div><b>{hunterFound}</b><span>sibling bugs found by the Hunter Droid</span></div>
      <div><b className="pine">{ran ? (ch.neverTwice.detected ? "Caught" : "Missed") : "—"}</b><span>a failure no one had seen before</span></div>
    </div>

    <section id="try">
      <div className="sh"><span className="kicker">Live demo · try it yourself</span><h2>Would this app ship?</h2>
        <p>A restaurant app says an order is confirmed. Run the real NeverTwice check and see what happens. Developers can open the code underneath.</p></div>
      <TryIt engineSrc={engineSrc} engineHash={engineHash} frozenHash={frozen?.hashes?.["immunity/engine.mjs"] ?? ""} />
    </section>

    <section id="experience">
      <div className="sh"><span className="kicker">Experience NeverTwice</span><h2>Walk through the run, step by step.</h2>
        <p>Every step below is recorded evidence from today’s run, not live agent activity.</p></div>
      <Walkthrough steps={steps} />
    </section>

    <section id="lists">
      <div className="sh"><span className="kicker">The incident</span><h2>Naughty or nice?</h2>
        <p>The same synthetic fleet, judged by the original code and by today’s code. Both lists are computed live from the real modules.</p></div>
      <div className="lists">
        <article className="list naughty">
          <header><h3>Naughty</h3><span className="count">{lies("before")}</span><span className="sub">claimed “all clear” with no evidence</span></header>
          {r.map(x => <div className={`item ${POSITIVE.has(x.before) && !POSITIVE.has(x.after) ? "liar" : ""}`} key={x.name}>
            <span className="n">{x.name}</span><span className="ev">{x.evidence}</span><span className={`st ${x.before}`}>{x.before}</span></div>)}
        </article>
        <article className="list nice">
          <header><h3>Nice</h3><span className="count">{lies("after")}</span><span className="sub">now tells the truth</span></header>
          {r.map(x => <div className={`item ${POSITIVE.has(x.before) && !POSITIVE.has(x.after) ? "honest" : ""}`} key={x.name}>
            <span className="n">{x.name}</span><span className="ev">{x.evidence}</span><span className={`st ${x.after}`}>{x.after}</span></div>)}
        </article>
      </div>
    </section>

    <section id="how">
      <div className="sh"><span className="kicker">How it works</span><h2>Six steps, in plain English.</h2></div>
      <div className="arch">
        {[["Vercel Board", "Where a bug is reported, claimed and tracked."],
          ["Factory Droid", "The AI worker: reproduces, fixes, writes the rule, hunts for look-alikes. Runs on Vercel AI Gateway."],
          ["NeverTwice engine", "Turns the lesson into a rule a computer can check: “never claim success without proof.”"],
          ["GitHub PR", "All changes arrive as one reviewable pull request."],
          ["Human approval", "A person decides what merges. Agents don’t ship on their own."],
          ["Vercel build gate", "Every deploy runs the rule. Break it, and Vercel refuses to ship."]].map(([t, d], i) => (
          <div className="archStep" key={t}><span>{String(i + 1).padStart(2, "0")}</span><b>{t}</b><p>{d}</p></div>
        ))}
      </div>
    </section>

    <section id="workshop">
      <div className="sh"><span className="kicker">Santa’s engineering workshop</span><h2>Four roles. One Droid. No shortcuts.</h2>
        <p>What each role did for incident NT-001, as recorded in pull request #1. One Factory Droid played all four parts in sequence.</p></div>
      <FactoryFloor stages={[
        { who: "Intake", act: `Vercel Board task filed and claimed (${R.boardTask.slice(0, 12)}…):`, result: "“report-worker shows healthy while disconnected”" },
        { who: "Detective", kind: "detective", act: "wrote a test that reproduces it:", result: "FAIL · actual “healthy”, expected “unknown”" },
        { who: "Surgeon", kind: "surgeon", act: "made the smallest fix in lib/health.mjs:", result: "tests pass · test not weakened" },
        { who: "Guardian", kind: "guardian", act: "wrote rule NT-001 and proved it:", result: "fix reverted → gate FAIL · restored → PASS" },
        { who: "Hunter", kind: "hunter", act: "scanned every status function for the same mistake:", result: `found ${hunterFound} more (cache “fresh”, backup “confirmed”) → fixed` },
        { who: "Human", act: "reviewed and merged pull request #1:", result: "co-authored by factory-droid[bot]" },
        { who: "Vercel", act: "runs NT-001 on every build:", result: `production Ready · reintroduced bug ${R.commits.regression.sha} rejected` },
      ]} />
    </section>

    <section id="reveal" className="reveal">
      <span className="kicker">The immunity challenge</span>
      <h2>We froze the rule. Then we showed it something it had never seen.</h2>
      {!ran ? <p className="lede">The held-out challenge has not been run yet.</p> : (<>
        <div className="sealrow">
          <div className="wax"><span>Frozen</span><b>{(frozen?.commit ?? ch.frozen?.commit ?? "").slice(0, 7)}</b></div>
          <p>Rule <b>NT-001 v1</b> was fingerprinted and committed before the held-out failure existed.
            Fingerprints since then: <b className={ch.rulesUnchangedSinceFreeze ? "pine" : "cran"}>{ch.rulesUnchangedSinceFreeze ? "unchanged" : "modified"}</b>.
            The unseen failure: {ch.holdout?.description}</p>
        </div>
        <div className="duel">
          <div className="side miss"><span className="kicker">Original test suite</span><div className="verdictWord">{ch.originalSuite.caught ? "Caught" : "Missed"}</div>
            <p>{ch.originalSuite.pass} tests passing. {ch.originalSuite.exercisesHoldout ? "" : "None of them ever look at this module."}</p></div>
          <div className="side hit"><span className="kicker">Frozen NeverTwice rule</span><div className="verdictWord">{ch.neverTwice.detected ? "Detected" : "Missed"}</div>
            <ul>{muts.map((m: any) => <li key={m.mutation}>{m.mutation} → still says <b>“{m.output}”</b></li>)}</ul></div>
        </div>
        <p className="control">And no false alarm: the correctly written version of the same module passed {ch.negativeControl.falsePositive ? "— no, it was flagged" : "cleanly"}.</p>
      </>)}
      <a className="btn primary" href="/immunity">Read the full readiness report</a>
    </section>

    <section id="ship" className="ship">
      <span className="kicker">The final gate</span>
      <h2>Not everything deserves to ship.</h2>
      <p className="lede center">We put the original bug back on a separate branch. Vercel ran the NT-001 gate during the build and refused it. Production never noticed.</p>
      <div className="deploys">
        <div className="deploy live">
          <span className="dstatus"><i />{R.commits.holdout.status}</span>
          <b>{R.commits.holdout.env}</b>
          <code>{R.commits.holdout.sha} · main</code>
          <p>{R.commits.holdout.label}</p>
          <small>Kept serving the verified version throughout</small>
        </div>
        <div className="deploy dead">
          <span className="dstatus"><i />{R.commits.regression.status} · {R.commits.regression.time}</span>
          <b>{R.commits.regression.env}</b>
          <code>{R.commits.regression.sha} · {R.commits.regression.branch}</code>
          <p>{R.commits.regression.label}</p>
          <pre>{`FAIL NT-001 lib/health.mjs#computeStatus
     ✗ worker null → "healthy"
     ✗ worker.lastHeartbeat stale → "healthy"   (+3 more)
NeverTwice gate: 1 violation(s). Deployment blocked.`}</pre>
          <small>Gate output for this change, reproduced locally with the same check that runs in the Vercel build</small>
        </div>
      </div>
      <p className="closing">Don’t just clear your backlog. Stop it from coming back.<br /><em>AI writes the code. NeverTwice remembers the consequences.</em></p>
      <p className="tagline">Fix today. Sleep tonight.</p>
    </section>
  </>);
}
