"use client";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { Robot } from "./workshop";

type Stage = { who: string; kind?: "detective" | "surgeon" | "guardian" | "hunter"; act: string; result: string };

/** Animated REPLAY of the recorded run (Dec 13, 2026). Not live agent activity. */
export function FactoryFloor({ stages }: { stages: Stage[] }) {
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [inspect, setInspect] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const kb = (f: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } };
  const play = () => { setInspect(null); setStep(0); setPlaying(true); };
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started.current) { started.current = true; play(); } }, { threshold: 0.4 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    if (step >= stages.length - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setStep(s => s + 1), 2300);
    return () => clearTimeout(t);
  }, [step, playing, stages.length]);

  const robots = stages.map((s, i) => ({ ...s, i })).filter(s => s.kind);
  const cur = stages[Math.max(step, 0)];
  // Column centers of the grid: intake .8fr, four robots 1fr each, gate .8fr.
  const W = [0.8, 1, 1, 1, 1, 0.8], T = W.reduce((a, b) => a + b, 0);
  const center = (c: number) => (W.slice(0, c).reduce((a, b) => a + b, 0) + W[c] / 2) / T * 100;
  const colOf = (i: number) => { const st = stages[i]; if (!st) return 0; if (st.kind) return robots.findIndex(r => r.i === i) + 1;
    if (i === 0) return 0; if (i === stages.length - 1) return 5; return 4.5; };
  const col = step < 0 ? 0 : colOf(step);
  const pct = col % 1 ? (center(Math.floor(col)) + center(Math.ceil(col))) / 2 : center(col);

  return (
    <div className="floor" ref={ref}>
      <div className="floorTop">
        <span className="rec">Replay of the recorded run · one Factory Droid, four roles · not live</span><span className="clickhint">Click any station to see its evidence</span>
        <button className="btn" onClick={play}>{playing ? "Running…" : "▶ Replay the factory"}</button>
      </div>
      <div className="line">
        <div className={`bay intake ${step >= 0 ? "lit" : ""}`} role="button" tabIndex={0} onClick={() => { setPlaying(false); setStep(stages.length - 1); setInspect(0); }} onKeyDown={kb(() => { setPlaying(false); setStep(stages.length - 1); setInspect(0); })}><span>Vercel Board</span><b>Incident in</b></div>
        {robots.map(r => {
          const state = step === r.i ? "working" : step > r.i ? "done" : "idle";
          return (
            <div className={`bot ${r.kind} ${state} ${inspect === r.i ? "inspect" : ""}`} key={r.who} role="button" tabIndex={0}
              onClick={() => { setPlaying(false); setStep(stages.length - 1); setInspect(r.i); }} onKeyDown={kb(() => { setPlaying(false); setStep(stages.length - 1); setInspect(r.i); })} title="Inspect evidence">
              <div className="bubble">{state === "working" ? <span className="dots"><i /><i /><i /></span> : state === "done" ? "✓" : ""}</div>
              <Robot kind={r.kind!} />
              {state === "working" && <div className="fx" />}
              <b>{r.who}</b>
            </div>
          );
        })}
        <div className={`bay gate ${step >= stages.length - 1 ? "lit" : ""}`} role="button" tabIndex={0} onClick={() => { setPlaying(false); setStep(stages.length - 1); setInspect(stages.length - 1); }} onKeyDown={kb(() => { setPlaying(false); setStep(stages.length - 1); setInspect(stages.length - 1); })}><span>Vercel</span><b>Gate</b></div>
        <div className="belt"><div className="ticket" style={{ left: `${pct}%` }}>NT-001</div></div>
      </div>
      {inspect !== null && (
        <div className="inspect-card"><span className="kicker">Evidence · {stages[inspect].who}</span>
          <p>{stages[inspect].act} <b>{stages[inspect].result}</b></p>
          <small>Recorded in Vercel Board task msg_9652f09e…_1 and pull request #1.</small>
          <button className="btn" onClick={() => setInspect(null)}>Close</button></div>
      )}
      <div className="console" aria-live="polite">
        {stages.slice(0, step + 1).map((s, i) => (
          <div key={i} className={i === step ? "now" : ""}><em>{s.who}</em> {s.act} <strong>{i < step || !playing || i === stages.length - 1 ? s.result : ""}</strong></div>
        ))}
        {step < 0 && <div className="hint">Scroll here or press Replay to watch the run.</div>}
        {step >= 0 && cur && playing && <div className="cursor">▌</div>}
      </div>
    </div>
  );
}
