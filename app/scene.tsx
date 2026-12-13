"use client";
import { useEffect, useRef, useState } from "react";

/** Gently falling snow on a canvas. Respects reduced-motion. */
export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0;
    const resize = () => { w = c.width = window.innerWidth; h = c.height = window.innerHeight; };
    resize(); window.addEventListener("resize", resize);
    const flakes = Array.from({ length: 140 }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2.2 + 0.6,
      s: Math.random() * 0.6 + 0.25, d: Math.random() * Math.PI * 2, o: Math.random() * 0.6 + 0.25,
    }));
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,250,240,${f.o})`; ctx.fill();
        if (!reduce) { f.y += f.s; f.d += 0.01; f.x += Math.sin(f.d) * 0.35; if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; } }
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={ref} className="snowfall" aria-hidden />;
}

export type Ornament = { module: string; fn: string; origin: string; claim: string; ok: boolean; probes: number; color: string; exception?: boolean; output?: string };

/** Dimensional, snow-covered tree. Each ornament is a real protected module; selecting one reveals its evidence. */
export function Tree({ ornaments }: { ornaments: Ornament[] }) {
  const [sel, setSel] = useState(0);
  const spots: [number, number][] = [[200, 178], [152, 262], [250, 270], [118, 360], [210, 352], [286, 372]];
  const lights = Array.from({ length: 26 }, (_, i) => {
    const t = i / 26, y = 130 + t * 300, spread = 30 + t * 150;
    return { x: 200 + Math.sin(i * 2.3) * spread * 0.85, y, d: (i % 6) * 0.5 };
  });
  const o = ornaments[sel];
  return (
    <div className="treewrap">
      <svg viewBox="0 0 400 520" className="tree" role="img" aria-label="Christmas tree; each ornament is a protected module">
        <defs>
          <radialGradient id="halo" cx="50%" cy="45%" r="50%"><stop offset="0" stopColor="#f5d68a" stopOpacity=".28" /><stop offset=".65" stopColor="#f5d68a" stopOpacity=".06" /><stop offset="1" stopColor="#f5d68a" stopOpacity="0" /></radialGradient>
          <linearGradient id="shade" x1="0" x2="1"><stop offset=".45" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".38" /></linearGradient>
          <linearGradient id="tierL" x1="0" x2="1"><stop offset="0" stopColor="#0d3b2a" /><stop offset=".5" stopColor="#1e6646" /><stop offset="1" stopColor="#0b2e21" /></linearGradient>
          <linearGradient id="snowcap" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#d8e3f0" /></linearGradient>
          <radialGradient id="bulb" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".25" stopColor="#fff" stopOpacity="0" /></radialGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" /></filter>
        </defs>
        <rect x="0" y="0" width="400" height="520" fill="url(#halo)" />
        <ellipse cx="200" cy="492" rx="170" ry="18" fill="#dfe8f3" opacity=".9" />
        <rect x="186" y="440" width="28" height="44" rx="4" fill="#4a2d1c" />
        {[[200, 70, 70, 200], [200, 140, 110, 300], [200, 220, 150, 400], [200, 300, 185, 455]].map(([cx, top, half, bottom], i) => (
          <g key={i}>
            <path d={`M${cx} ${top} L${cx - half} ${bottom} Q${cx} ${bottom + 18} ${cx + half} ${bottom} Z`} fill="url(#tierL)" />
            <path d={`M${cx} ${top} L${cx - half} ${bottom} Q${cx} ${bottom + 18} ${cx + half} ${bottom} Z`} fill="url(#shade)" />
            <path d={`M${cx} ${top} L${cx - half * 0.1} ${top + (bottom - top) * 0.16} Q${cx} ${top + (bottom - top) * 0.2} ${cx + half * 0.1} ${top + (bottom - top) * 0.16} Z`} fill="url(#snowcap)" opacity=".7" />
            <path d={`M${cx - half * 0.98} ${bottom - 2} Q${cx - half * 0.6} ${bottom - 22} ${cx - half * 0.35} ${bottom - 6} Q${cx - half * 0.1} ${bottom - 20} ${cx + half * 0.15} ${bottom - 5} Q${cx + half * 0.45} ${bottom - 22} ${cx + half * 0.7} ${bottom - 6} Q${cx + half * 0.85} ${bottom - 14} ${cx + half * 0.98} ${bottom - 2} Q${cx} ${bottom + 16} ${cx - half * 0.98} ${bottom - 2} Z`} fill="url(#snowcap)" opacity=".95" />
          </g>
        ))}
        {lights.map((l, i) => <circle key={i} cx={l.x} cy={l.y} r="2.6" className="tlight" style={{ animationDelay: `${l.d}s` }} />)}
        <g className="star"><circle cx="200" cy="58" r="22" fill="#f5d68a" filter="url(#glow)" opacity=".8" />
          <polygon points="200,34 207,51 226,52 211,63 216,82 200,71 184,82 189,63 174,52 193,51" fill="#f8dc8f" /></g>
        {ornaments.slice(0, spots.length).map((orn, i) => (
          <g key={i} className={`orn ${i === sel ? "sel" : ""}`} onClick={() => setSel(i)} tabIndex={0} role="button"
             onKeyDown={e => (e.key === "Enter" || e.key === " ") && setSel(i)} aria-label={`${orn.module}: show evidence`}>
            <line x1={spots[i][0]} y1={spots[i][1] - 26} x2={spots[i][0]} y2={spots[i][1] - 15} stroke="#c9b27a" strokeWidth="1.2" />
            <rect x={spots[i][0] - 4} y={spots[i][1] - 17} width="8" height="5" rx="1" fill="#c9b27a" />
            <circle cx={spots[i][0]} cy={spots[i][1]} r="13" fill={orn.color} />
            <circle cx={spots[i][0]} cy={spots[i][1]} r="13" fill="url(#bulb)" />
            {i === sel && <circle cx={spots[i][0]} cy={spots[i][1]} r="19" fill="none" stroke="#f8dc8f" strokeWidth="1.5" strokeDasharray="3 4" />}
          </g>
        ))}
      </svg>
      {o && (
        <div className="ornCard" aria-live="polite">
          <span className="kicker">{o.exception ? "Legitimate fallback" : o.origin}</span>
          <b>{o.module}</b>
          <span className="fn">{o.fn}()</span>
          {o.exception
            ? <p>Missing preference falls back to <code>{o.output}</code>. The rule leaves it alone.</p>
            : <p>May only say <code>{o.claim}</code> with evidence. The deploy gate removed, nulled or staled that evidence {o.probes} ways.</p>}
          <span className={`seal ${o.ok ? "ok" : "bad"}`}>{o.ok ? (o.exception ? "Preserved" : "Protected · every build") : "Violated"}</span>
          <small>Select another ornament</small>
        </div>
      )}
    </div>
  );
}

export type Step = { kicker: string; title: string; body: string; proof: string[] };

/** Guided walkthrough of the RECORDED run. Nothing here is live agent activity. */
export function Walkthrough({ steps }: { steps: Step[] }) {
  const [i, setI] = useState(0);
  const s = steps[i];
  return (
    <div className="walk">
      <div className="walkTabs" role="tablist">
        {steps.map((x, k) => (
          <button key={k} role="tab" aria-selected={k === i} className={k === i ? "on" : k < i ? "done" : ""} onClick={() => setI(k)}>
            <span>{String(k + 1).padStart(2, "0")}</span>{x.kicker}
          </button>
        ))}
      </div>
      <div className="walkBody" role="tabpanel">
        <span className="rec">Recorded run · not live</span>
        <h3>{s.title}</h3>
        <p>{s.body}</p>
        <ul>{s.proof.map(p => <li key={p}>{p}</li>)}</ul>
        <div className="walkNav">
          <button className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
          <span>{i + 1} / {steps.length}</span>
          <button className="btn primary" disabled={i === steps.length - 1} onClick={() => setI(i + 1)}>Next</button>
        </div>
      </div>
    </div>
  );
}
