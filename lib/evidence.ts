// Reads the real results produced at build time (tests, gate, Hunter, challenge). No invented numbers.
import fs from "node:fs";
import path from "node:path";

const read = (p: string): any => {
  try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), p), "utf8")); } catch { return null; }
};

export function evidence() {
  const dir = path.join(process.cwd(), "immunity/rules");
  const rules: any[] = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter(f => f.endsWith(".json")).map(f => read(`immunity/rules/${f}`)).filter(Boolean)
    : [];
  return {
    rules,
    gate: read("immunity/results/gate.json"),
    hunter: read("immunity/results/hunter.json"),
    challenge: read("immunity/results/challenge.json"),
    frozen: read("immunity/frozen.json"),
  };
}

export const POSITIVE = new Set(["healthy", "fresh", "confirmed", "paid"]);
