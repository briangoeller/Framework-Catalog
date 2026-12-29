// The Finder's relay: a Cloudflare Worker that holds the Claude API key, so the
// public site never has to. It answers two requests, /questions and /answer,
// and only sends Claude the Finder's own prompts. It stores no questions.
//
// Secrets: ANTHROPIC_API_KEY, ACCESS_CODE. Settings and the counter: wrangler.toml.
import { LIMITS, askQuestions, answer, entriesFrom, parseJson } from "../tools/finder/core.js";

let catalog; // kept while this copy of the Worker stays warm
let loadedAt = 0;

async function loadCatalog(env) {
  if (catalog && Date.now() - loadedAt < 3600_000) return catalog;
  const get = async (f) => {
    const r = await fetch(env.CATALOG_URL + f);
    if (!r.ok) throw new Error("catalog");
    return r;
  };
  const [index, jsonl] = await Promise.all([
    get("finder-index.json").then((r) => r.json()),
    get("finder-entries.jsonl").then((r) => r.text()),
  ]);
  catalog = { index, entries: (names) => entriesFrom(jsonl, names) };
  loadedAt = Date.now();
  return catalog;
}

const claude = (env) => async (prompt) => {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: env.MODEL,
      max_tokens: 8000,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!r.ok) {
    console.error("Claude API error", r.status); // the status only, never the question
    throw new Error(r.status === 429 || r.status === 529 ? "rate_limited" : "failed");
  }
  const data = await r.json();
  if (data.stop_reason === "refusal") throw new Error("refused");
  return parseJson(data.content.filter((b) => b.type === "text").map((b) => b.text).join(""));
};

// Adds one to today's count and says whether it is still within the limit.
// The counter can lag by a few seconds, so treat it as approximate: the real
// ceiling is prepaid API credit with auto-reload off.
async function withinLimit(env, kind, max) {
  const key = `${kind}:${new Date().toISOString().slice(0, 10)}`;
  const used = Number(await env.COUNTS.get(key)) || 0;
  if (used >= max) return false;
  await env.COUNTS.put(key, String(used + 1), { expirationTtl: 172800 });
  return true;
}

export default {
  async fetch(request, env) {
    const cors = {
      "access-control-allow-origin": env.ALLOWED_ORIGIN,
      "access-control-allow-headers": "content-type, x-finder-code",
      "access-control-allow-methods": "POST",
      vary: "origin",
    };
    const reply = (status, body) => Response.json(body, { status, headers: { ...cors, "cache-control": "no-store" } });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const { pathname } = new URL(request.url);
    if (request.method !== "POST" || !["/questions", "/answer"].includes(pathname)) return reply(404, { error: "not_found" });
    if (!env.ACCESS_CODE || request.headers.get("x-finder-code") !== env.ACCESS_CODE) return reply(403, { error: "bad_code" });

    let body;
    try { body = JSON.parse((await request.text()).slice(0, 8000)); } catch { return reply(400, { error: "bad_request" }); }
    const ok = (v, max) => typeof v === "string" && v.length <= max;
    if (!body || !ok(body.situation, LIMITS.situation) || !body.situation.trim()) return reply(400, { error: "bad_request" });
    if (pathname === "/answer" && !ok(body.answers ?? "", LIMITS.answers)) return reply(400, { error: "bad_request" });

    try {
      const max = Number(env.DAILY_LIMIT) || 0;
      if (pathname === "/questions") {
        if (!(await withinLimit(env, "q", max * 2))) return reply(429, { error: "daily_limit" });
        return reply(200, await askQuestions(claude(env), body.situation));
      }
      if (!(await withinLimit(env, "a", max))) return reply(429, { error: "daily_limit" });
      return reply(200, await answer(claude(env), await loadCatalog(env), body));
    } catch (e) {
      const known = ["rate_limited", "refused"].includes(e.message);
      if (!known) console.error("Finder error:", e.message);
      return reply(known ? 503 : 502, { error: known ? e.message : "failed" });
    }
  },
};
