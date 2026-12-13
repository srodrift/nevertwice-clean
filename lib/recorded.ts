// RECORDED EVIDENCE from the run on Dec 13, 2026 (Vercel dashboard, GitHub PR #1, Vercel Board, terminal logs).
// These are historical facts, not live data. Commit refs are as shown on the Vercel Deployments page.
export const RECORDED = {
  date: "Dec 13, 2026",
  boardTask: "msg_9652f09e-16b4-4df3-9a60-a921c97130cd_1",
  pr: "Pull request #1 · co-authored by factory-droid[bot] · merged by srodrift",
  model: "Factory Droid (Fable 5.1) via Vercel AI Gateway",
  commits: {
    seeded: { sha: "6f1c526", label: "Seeded state: bugs present, no rules", status: "Ready", env: "Production" },
    merged: { sha: "7e69c38", label: "Merge PR #1: fix, rule NT-001, Hunter repairs", status: "Ready", env: "Production" },
    frozen: { sha: "2f6385d", label: "Freeze NT-001 v1 before held-out challenge", status: "Ready", env: "Production" },
    holdout: { sha: "6099dd4", label: "Introduce held-out failure (after freeze)", status: "Ready", env: "Production" },
    regression: { sha: "30afcb3", label: "Regression demo: reintroduce NT-001 bug", status: "Error", env: "Preview", branch: "regression-demo", time: "3s" },
  },
};
