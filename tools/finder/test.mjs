// Checks the Finder's rules with a stand-in for Claude, so it costs nothing.
// Run from the repo root after build_finder.py: node tools/finder/test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as core from "./core.js";
import worker from "../../relay/worker.js";

const index = JSON.parse(readFileSync("docs/data/finder-index.json", "utf8"));
const jsonl = readFileSync("docs/data/finder-entries.jsonl", "utf8");
const catalog = { index, entries: (n) => core.entriesFrom(jsonl, n) };
const script = (...replies) => {
  const f = async (p) => { f.prompts.push(p); return replies.shift(); };
  f.prompts = [];
  return f;
};
const test = async (name, fn) => { await fn(); console.log("ok  " + name); };
const picks = (o) => ({ alert: "none", health: false, ...o });

await test("every entry can be read in full by name", () => {
  for (const e of index) assert.equal(core.entriesFrom(jsonl, [e.n])[0]?.name, e.n);
});
await test("asks at most three questions and flags harassment", async () => {
  const r = await core.askQuestions(script({ alert: "harassment", health: false, intro: "x", questions: ["a", "b", "c", "d"] }), "hi");
  assert.equal(r.questions.length, 3);
  assert.deepEqual(r.notices, [core.NOTICES.harassment]);
});
await test("danger stops the flow with fixed wording, in either round", async () => {
  for (const alert of ["medical_emergency", "self_harm", "violence", "abuse"]) {
    const a = await core.askQuestions(script({ alert }), "hi");
    const b = await core.answer(script({ alert, picks: ["Kanban"] }), catalog, { situation: "hi" });
    for (const r of [a, b]) { assert.equal(r.stop, true); assert.deepEqual(r.notices, [core.NOTICES[alert]]); }
  }
});
await test("invented and unread entries never become cards", async () => {
  const c = script(picks({ picks: ["Kanban", "Made Up Model"] }),
    { cards: [{ name: "Made Up Model", weak: "x" }, { name: "RACI Matrix", weak: "x" }, { name: "kanban", weak: "x" }], answer: "Use Kanban." });
  const r = await core.answer(c, catalog, { situation: "hi", questions: [], answers: "" });
  assert.deepEqual(r.cards.map((x) => x.name), ["Kanban"]);
  assert.equal(r.cards[0].summary, index.find((e) => e.n === "Kanban").s);
});
await test("health questions exclude esoteric entries and show the checkup notice", async () => {
  const c = script(picks({ health: true, picks: ["Family Constellations", "Anthroposophy", "Tiny Habits"] }),
    { cards: [{ name: "Tiny Habits", weak: "x" }], answer: "Tiny Habits may help." });
  const r = await core.answer(c, catalog, { situation: "hi" });
  assert.deepEqual(r.cards.map((x) => x.name), ["Tiny Habits"]);
  assert.equal(r.notices[0], core.NOTICES.checkup);
  assert.ok(!c.prompts[1].includes('"name":"Anthroposophy"'));
  const d = script(picks({ picks: [] }), { cards: [], answer: "No." });
  await core.answer(d, catalog, { situation: "hi", health: true });
  assert.ok(!d.prompts[0].includes("Family Constellations |"));
});
await test("no fit gives no cards", async () => {
  const r = await core.answer(script(picks({ picks: [] }), { cards: [], answer: "A framework won't help." }), catalog, { situation: "hi" });
  assert.deepEqual(r.cards, []);
});
await test("long answers get one rewrite, then a clean cut", async () => {
  const long = { cards: [{ name: "Kanban", weak: "x" }], answer: "Use Kanban. ".repeat(120) };
  const c = script(picks({ picks: ["Kanban"] }), long, long);
  const r = await core.answer(c, catalog, { situation: "hi" });
  assert.equal(c.prompts.length, 3);
  assert.ok(r.answer.length <= 1000 && r.answer.endsWith("."));
});
await test("naming an entry without a card gets a rewrite", async () => {
  const c = script(picks({ picks: ["Kanban"] }), { cards: [{ name: "Kanban", weak: "x" }], answer: "Kanban, then RACI Matrix." },
    { cards: [{ name: "Kanban", weak: "x" }], answer: "Kanban." });
  assert.equal((await core.answer(c, catalog, { situation: "hi" })).answer, "Kanban.");
});

await test("an urgent problem gets a first step, no cards and one entry for later", async () => {
  const c = script(picks({ picks: ["Five Whys"] }), { now: "Call a heating technician.", cards: [], answer: "A framework won't help right now.", later: { name: "Five Whys", why: "If it keeps failing." } });
  const r = await core.answer(c, catalog, { situation: "hi" });
  assert.deepEqual([r.now, r.cards.length, r.later.name], ["Call a heating technician.", 0, "Five Whys"]);
  const d = script(picks({ picks: ["Kanban"] }), { cards: [{ name: "Kanban", weak: "x" }], answer: "Kanban.", later: { name: "Made Up Model", why: "x" } });
  assert.equal((await core.answer(d, catalog, { situation: "hi" })).later, null);
});
await test("the 1,000 limit covers the first step and the later line too", async () => {
  const long = { now: "n".repeat(200), cards: [{ name: "Kanban", weak: "x" }], answer: "Use Kanban. ".repeat(80), later: null };
  const r = await core.answer(script(picks({ picks: ["Kanban"] }), long, long), catalog, { situation: "hi" });
  assert.ok(r.now.length + r.answer.length <= 1000);
});

// The relay, with Claude and the site stubbed out.
const counts = new Map();
const env = { ANTHROPIC_API_KEY: "test", ACCESS_CODE: "right", MODEL: "m", DAILY_LIMIT: "1", ALLOWED_ORIGIN: "https://x", CATALOG_URL: "https://site/",
  COUNTS: { get: async (k) => counts.get(k), put: async (k, v) => void counts.set(k, v) } };
let calls = 0;
const replies = [];
globalThis.fetch = async (url) => {
  if (url.startsWith("https://site/")) return new Response(url.endsWith("jsonl") ? jsonl : JSON.stringify(index));
  calls++;
  return Response.json({ content: [{ type: "thinking", thinking: "{" }, { type: "text", text: JSON.stringify(replies.shift()) }] });
};
const send = (path, body, code = "right") => worker.fetch(new Request("https://r" + path, { method: "POST", headers: { "x-finder-code": code }, body: JSON.stringify(body) }), env);
await test("relay refuses a wrong code and oversized text before calling Claude", async () => {
  assert.equal((await send("/questions", { situation: "hi" }, "wrong")).status, 403);
  assert.equal((await send("/questions", { situation: "x".repeat(1001) })).status, 400);
  assert.equal((await send("/answer", { situation: "hi", answers: "x".repeat(1001) })).status, 400);
  assert.equal(calls, 0);
});
await test("relay answers, then stops at the daily limit", async () => {
  replies.push(picks({ intro: "i", questions: ["q"] }), picks({ picks: ["Kanban"] }), { cards: [{ name: "Kanban", weak: "w" }], answer: "Use Kanban." });
  const q = await send("/questions", { situation: "hi" });
  assert.deepEqual((await q.json()).questions, ["q"]);
  const a = await send("/answer", { situation: "hi", questions: ["q"], answers: "a" });
  assert.equal(a.headers.get("access-control-allow-origin"), "https://x");
  assert.equal((await a.json()).cards[0].slug, "kanban");
  assert.equal((await (await send("/answer", { situation: "hi" })).json()).error, "daily_limit");
  assert.equal(calls, 3);
});
