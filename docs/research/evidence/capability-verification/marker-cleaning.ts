// Cost of removing nested chat markers: repeating the regex against one pass with a stack.
const NAMES = ["begin_of_text", "end_of_text", "start_header_id", "end_header_id", "eot_id", "eom_id"].map(n => `<|${n}|>`);
const RE = /<\|(begin_of_text|end_of_text|start_header_id|end_header_id|eot_id|eom_id)\|>/g;
export const once = (s: string) => s.replace(RE, "");
export const repeated = (s: string) => { let p; do { p = s; s = once(s); } while (s !== p); return s; };
export const linear = (s: string) => { const out: string[] = []; for (const ch of s) { out.push(ch); if (ch === ">") for (const m of NAMES) if (out.length >= m.length && out.slice(-m.length).join("") === m) { out.length -= m.length; break; } } return out.join(""); };
let seed = 1; const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
const parts = [...NAMES, "<|", "|>", "<|start_", "header_id|>", "<|eot", "_id|>", "x", "é😀", "<", ">", "|"];
let left = 0, left1 = 0, differs = 0; for (let i = 0; i < 100000; i++) { const s = Array.from({ length: rnd(9) }, () => parts[rnd(parts.length)]).join(""); if (linear(s).search(RE) >= 0) left++; if (once(s).search(RE) >= 0) left1++; if (linear(s) !== repeated(s)) differs++; }
console.log("100000 random texts: markers left by one replace", left1, "by the stack", left, "| stack differs from repeating:", differs);
for (const kb of [50, 200, 400]) { const n = Math.floor(kb * 1000 / 10); const s = "<|eot_".repeat(n) + "id|>".repeat(n); const t = performance.now(); const a = repeated(s); const u = performance.now(); const b = linear(s); console.log(`${kb} KB nested: repeating ${Math.round(u - t)} ms, stack ${Math.round(performance.now() - u)} ms, both empty: ${a === "" && b === ""}`); }
{ const s = "ordinary text with <b>html</b> and x > y. ".repeat(250000); const t = performance.now(); once(s); const u = performance.now(); linear(s); console.log(`10 MB ordinary: replace ${Math.round(u - t)} ms, stack ${Math.round(performance.now() - u)} ms`); }
