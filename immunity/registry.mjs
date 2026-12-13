import fs from "node:fs"; import path from "node:path";
export function rules(root) {
  const dir = path.join(root, "immunity/rules");
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(".json")).sort()
    .map(f => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))) : [];
}
