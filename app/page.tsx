import { computeStatus } from "@/lib/health.mjs";
import { cacheState } from "@/lib/cache.mjs";
import { backupStatus } from "@/lib/backup.mjs";
import { fleet } from "@/lib/fleet";
export const dynamic = "force-dynamic";

export default function Monitor() {
  const now = Date.now();
  const rows = fleet(now).map(s => ({ ...s, status: computeStatus({ worker: s.worker, now }) }));
  const cache = cacheState({ entry: null, now });
  const backup = backupStatus({ job: null });
  return (<>
    <h1>Service monitor</h1>
    <p className="tag">Fix today. Sleep tonight.</p>
    <div className="grid">
      {rows.map(r => (
        <div className="card" key={r.name}>
          <div className="row"><b>{r.name}</b><span className={`badge ${r.status}`}>{r.status}</span></div>
          <div className="dim">{r.worker === null ? "Worker connection: disconnected"
            : r.worker.error ? `Error: ${r.worker.error}`
            : `Last heartbeat: ${Math.round((now - (r.worker.lastHeartbeat ?? now)) / 1000)}s ago`}</div>
        </div>
      ))}
      <div className="card"><div className="row"><b>pricing-cache</b><span className={`badge ${cache}`}>{cache}</span></div>
        <div className="dim">Cache entry: none loaded</div></div>
      <div className="card"><div className="row"><b>nightly-backup</b><span className={`badge ${backup}`}>{backup}</span></div>
        <div className="dim">Backup job record: missing</div></div>
    </div>
  </>);
}
