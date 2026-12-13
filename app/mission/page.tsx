import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { evidence } from "@/lib/evidence";
import { RECORDED as R } from "@/lib/recorded";
import { TryIt } from "../tryit";
import { FactoryFloor } from "../floor";
export const dynamic = "force-static";

export default function Mission() {
  const { rules, frozen, challenge: ch } = evidence();
  const scope = rules.flatMap((x: any) => x.scope ?? []);
  const hunterFound = scope.filter((s: any) => /hunter/i.test(s.origin ?? "")).length;
  const engineSrc = fs.readFileSync(path.join(process.cwd(), "immunity/engine.mjs"), "utf8");
  const engineHash = crypto.createHash("sha256").update(engineSrc).digest("hex");
  const c = R.commits;
  return (<>
    <header className="mhead">
      <span className="kicker">Mission Control</span>
      <h1>What you do, <em>and what the factory did.</em></h1>
    </header>
    <div className="mgrid">
      <section className="mpanel">
        <span className="tagLive">LIVE VERIFICATION</span>
        <p className="msub">Runs the frozen NT-001 engine on your code, right now. This checks code; it does not create a deployment.</p>
        <TryIt engineSrc={engineSrc} engineHash={engineHash} frozenHash={frozen?.hashes?.["immunity/engine.mjs"] ?? ""} />
      </section>
      <section className="mpanel">
        <span className="tagRec">RECORDED EXECUTION EVIDENCE · {R.date}</span>
        <p className="msub">From the Vercel Deployments page for project nevertwice-clean at the time of the regression test. Current production has since been updated with display-only changes.</p>
        <div className="mdeploy live"><span className="dstatus"><i />Ready</span><b>Production</b>
          <code>{c.holdout.sha} · main</code><p>{c.holdout.label}</p><small>Kept serving the verified version while the regression was rejected</small></div>
        <div className="mdeploy dead"><span className="dstatus"><i />Error · {c.regression.time}</span><b>Preview</b>
          <code>{c.regression.sha} · {c.regression.branch}</code><p>{c.regression.label}</p>
          <pre>{`FAIL NT-001 lib/health.mjs#computeStatus
     ✗ worker null → "healthy"   (+4 more)
NeverTwice gate: 1 violation(s). Deployment blocked.`}</pre>
          <small>Gate output for this change, reproduced locally with the same check the Vercel build runs</small></div>
        <div className="mtrail">
          <div><span>Board task</span><code>{R.boardTask.slice(0, 16)}…</code><em>completed</em></div>
          <div><span>Pull request</span><code>#1</code><em>co-authored by factory-droid[bot]</em></div>
          <div><span>Rule frozen</span><code>{(frozen?.commit ?? "").slice(0, 7)}</code><em>{ch?.rulesUnchangedSinceFreeze ? "unchanged since" : "check"}</em></div>
          <div><span>Unseen failure</span><code>tests: {ch?.originalSuite?.caught ? "caught" : "missed"}</code><em>rule: {ch?.neverTwice?.detected ? "detected" : "missed"}</em></div>
          <p className="fine">Repository, Board and Vercel dashboard are private to the team; they are shown in the demo video.</p>
        </div>
      </section>
    </div>
    <section className="mpanel mbottom">
      <span className="tagRec">RECORDED EXECUTION EVIDENCE · Factory Droid via Vercel AI Gateway</span>
      <FactoryFloor stages={[
        { who: "Intake", act: "Vercel Board task filed and claimed:", result: "“report-worker shows healthy while disconnected”" },
        { who: "Detective", kind: "detective", act: "reproduced it:", result: "FAIL · actual “healthy”, expected “unknown”" },
        { who: "Surgeon", kind: "surgeon", act: "smallest fix:", result: "tests pass · test not weakened" },
        { who: "Guardian", kind: "guardian", act: "wrote rule NT-001:", result: "gate FAIL without fix · PASS with it" },
        { who: "Hunter", kind: "hunter", act: "searched for the same mistake:", result: `found ${hunterFound} more → fixed` },
        { who: "Human", act: "merged PR #1:", result: "co-authored by factory-droid[bot]" },
        { who: "Vercel", act: "enforces NT-001 on every build:", result: `regression ${R.commits.regression.sha} rejected` },
      ]} />
    </section>
  </>);
}
