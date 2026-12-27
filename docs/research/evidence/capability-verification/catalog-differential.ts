// Reference contract: OMP 19.8.14's bundled catalog, against what this repo declares.
import { getBundledModels, getBundledProviders } from "@oh-my-pi/pi-catalog/src/models.ts";
import { CapabilityRegistry } from "../../../../packages/core/src/index";
const map: Record<string,string[]> = { anthropic:["anthropic"], openai:["openai"], gemini:["google"] };
const cat = (p: string) => getBundledModels(p);
console.log("catalog providers", getBundledProviders().length, "models", getBundledProviders().reduce((n,p)=>n+cat(p).length,0));
const r = new CapabilityRegistry();
for (const [ours, theirs] of Object.entries(map)) {
  const known = new Map(theirs.flatMap(cat).map(m => [m.id, m]));
  const p = r.getProvider(ours as any)!; const mine = new Set([...(p.batch.eligibleModels ?? []), ...p.features.flatMap(f => f.compatibleModels ?? [])]);
  console.log(ours, "declared", mine.size, "| not in catalog:", [...mine].filter(m => !known.has(m)).join(",") || "none", "| in catalog, not declared:", [...known.keys()].filter(m => !mine.has(m)).length);
  console.log("   undeclared:", [...known.keys()].filter(m => !mine.has(m)).join(" ").slice(0, 900));
}
const eff = cat("anthropic").map(m => `${m.id}: ${(m as any).thinking?.efforts ?? "-"} ctx=${m.contextWindow} out=${m.maxTokens}`); console.log(eff.join("\n"));
const defaults: [string,string][] = [["openai","gpt-6.1-sol"],["mistral","mistral-large-latest"],["xai","grok-4.6"],["deepseek","deepseek-v4-pro"],["moonshot","kimi-k3.1-pro"],["together","zai-org/GLM-5.3-Flash"],["google","gemini-flash-latest"],["anthropic","claude-opus-5-6"]];
for (const [p,m] of defaults) { const hit = getBundledProviders().filter(q => cat(q).some(x => x.id === m)); console.log("default", p, m, "->", hit.slice(0,5).join(",") || "NOT IN CATALOG"); }
let bad=0, n=0; for (const p of getBundledProviders()) for (const m of cat(p)) { n++; if (m.maxTokens && m.contextWindow && m.maxTokens > m.contextWindow) bad++; } console.log("catalog models with output>context:", bad, "of", n);
