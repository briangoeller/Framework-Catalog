// The Finder page. It talks to a relay (public site) or, on the private test
// page, straight to the viewer's own Claude account.
const $ = (id) => document.getElementById(id);
const meta = (n) => document.querySelector(`meta[name="${n}"]`)?.content ?? "";
const relay = meta("finder-relay");
const entryBase = meta("finder-entries");
const code = new URLSearchParams(location.hash.slice(1)).get("code") ?? "";

let state = { step: 1, situation: "", answers: "", asked: null, result: null };
let backend = null;
let busy = false;

const MESSAGES = {
  bad_code: "This link's access code isn't valid any more. Ask for a new link.",
  daily_limit: "The finder has reached its limit for today. Please try again tomorrow.",
  rate_limited: "Claude is busy or a usage limit was reached. Please try again later.",
  not_granted: "The finder needs your permission to use Claude. Reload the page to be asked again.",
  refused: "Claude declined to answer this one. Try describing it differently.",
};
const messageFor = (e) => MESSAGES[e?.code] ?? "Something went wrong, and nothing you typed was lost. Please try again.";

// ---- Backends ----
function relayBackend() {
  const post = async (path, body) => {
    const r = await fetch(relay.replace(/\/$/, "") + path, {
      method: "POST",
      headers: { "content-type": "application/json", "x-finder-code": code },
      body: JSON.stringify(body),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw { code: data.error ?? "failed" };
    return data;
  };
  return { ask: (situation) => post("/questions", { situation }), answer: (asked) => post("/answer", asked) };
}

async function claudeBackend() {
  const sample = await window.claude.use("sample");
  if (!sample) return null;
  const core = await import("./finder-core.js");
  const complete = (prompt) => sample.json(prompt, { cache: false });
  let index, jsonl;
  const load = async (path) => {
    const r = await fetch(path);
    if (!r.ok) throw { code: "failed" };
    return r;
  };
  return {
    ask: (situation) => core.askQuestions(complete, situation),
    answer: async (asked, onStage) => {
      index ??= await (await load("data/finder-index.json")).json();
      jsonl ??= await (await load("data/finder-entries.jsonl")).text();
      return core.answer(complete, { index, entries: (names) => core.entriesFrom(jsonl, names) }, asked, onStage);
    },
  };
}

// ---- Drawing. AI text is only ever set as text, never as HTML. ----
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const notices = (list) => (list ?? []).map((t) => el("p", { className: "notice" }, t));

const entryLink = (name, slug) =>
  el("a", { href: `${entryBase}${encodeURIComponent(slug)}.html`, target: "_blank", rel: "noopener" }, name);

function withBold(paragraph, names) {
  const p = el("p");
  let rest = paragraph;
  while (rest) {
    const next = names.map((n) => [rest.indexOf(n), n]).filter(([i]) => i >= 0)
      .sort((a, b) => a[0] - b[0] || b[1].length - a[1].length)[0];
    if (!next) { p.append(rest); break; }
    p.append(rest.slice(0, next[0]), el("strong", {}, next[1]));
    rest = rest.slice(next[0] + next[1].length);
  }
  return p;
}

function count(box, out) {
  out.textContent = `${box.value.length} of ${box.maxLength}`;
}

function draw() {
  const { step, asked, result } = state;
  const s = $("situation"), a = $("answers");
  s.readOnly = step > 1;
  $("ask").hidden = $("privacy").hidden = $("count1").hidden = step > 1;
  s.rows = step > 1 ? Math.min(8, Math.ceil(s.value.length / 70) + 1) : 5;
  count(s, $("count1"));

  $("step2").hidden = !asked;
  if (asked) {
    $("notices2").replaceChildren(...(result && !asked.stop ? [] : notices(asked.notices)));
    for (const id of ["h2", "intro", "questions", "form2"]) $(id).hidden = asked.stop;
    $("intro").textContent = asked.intro ?? "";
    $("questions").replaceChildren(...(asked.questions ?? []).map((q) => el("li", {}, q)));
    a.readOnly = !!result;
    a.placeholder = result ? "Skipped" : "";
    $("form2").querySelector(".under").hidden = $("form2").querySelector(".hint").hidden = !!result;
    count(a, $("count2"));
  }

  $("step3").hidden = !result;
  if (result) {
    const cards = result.cards ?? [];
    $("notices3").replaceChildren(...notices(result.notices));
    $("h3").textContent = result.stop ? "" : cards.length ? "Frameworks for your situation" : "No framework for this right now";
    $("now").hidden = !result.now;
    $("nowtext").textContent = result.now ?? "";
    $("cards").hidden = !cards.length;
    $("ai").hidden = result.stop;
    $("cards").replaceChildren(...cards.map((c) => {
      const body = el("div", {}, el("h3", {}, entryLink(c.name, c.slug)), el("p", {}, c.summary));
      if (c.weak) body.append(el("p", { className: "weak" }, el("b", {}, "Weak spot: "), c.weak));
      return el("li", {}, body);
    }));
    $("answer").replaceChildren(...String(result.answer ?? "").split(/\n+/).filter(Boolean)
      .map((p) => withBold(p, cards.map((c) => c.name))));
    $("later").hidden = !result.later;
    if (result.later) {
      const { name, slug, why } = result.later;
      $("later").replaceChildren(el("strong", {}, "For later: "), entryLink(name, slug), why ? `. ${why}` : "");
    }
  }
  $("again").hidden = !asked;
}

function status(text, bad) {
  $("status").hidden = !text;
  $("status").textContent = text ?? "";
  $("status").classList.toggle("bad", !!bad);
}

async function run(text, work, focus) {
  if (busy) return;
  busy = true;
  for (const b of document.querySelectorAll("button")) b.disabled = true;
  status(text);
  try {
    await work();
    status("");
    draw();
    $(focus).focus({ preventScroll: true });
    $(focus).scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  } catch (e) {
    status(messageFor(e), true);
  } finally {
    busy = false;
    for (const b of document.querySelectorAll("button")) b.disabled = false;
  }
}

const STAGES = {
  choosing: () => "Reading the whole catalog list…",
  reading: (n) => (n ? `Reading ${n} ${n === 1 ? "entry" : "entries"} in full…` : "Nothing in the catalog fits. Writing back…"),
  writing: () => "Writing your answer…",
};

$("step1").addEventListener("submit", (ev) => {
  ev.preventDefault();
  state.situation = $("situation").value.trim();
  if (!state.situation) { status("Describe the situation first.", true); return $("situation").focus(); }
  run("Reading your situation…", async () => {
    state.asked = await backend.ask(state.situation);
    state.step = 2;
  }, "step2");
});

function finish(answers) {
  state.answers = answers;
  if (!answers) $("answers").value = "";
  run("Reading the catalog. This can take a minute or two…", async () => {
    const { questions, health } = state.asked;
    state.result = await backend.answer({ situation: state.situation, questions, health, answers },
      (stage, n) => status(STAGES[stage]?.(n)));
    state.step = 3;
  }, "step3");
}
$("form2").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const answers = $("answers").value.trim();
  if (!answers) { status("Answer in the box, or skip the questions.", true); return $("answers").focus(); }
  finish(answers);
});
$("skip").addEventListener("click", () => finish(""));
$("again").addEventListener("click", () => {
  state = { step: 1, situation: "", answers: "", asked: null, result: null };
  $("situation").value = $("answers").value = "";
  status("");
  draw();
  $("situation").focus();
});
$("situation").addEventListener("input", () => count($("situation"), $("count1")));
$("answers").addEventListener("input", () => count($("answers"), $("count2")));

// ---- Start ----
function closed(text) {
  $("closed").textContent = text;
  $("closed").hidden = false;
}
async function start(saved) {
  if (saved?.state) {
    state = saved.state;
    $("situation").value = saved.situation ?? "";
    $("answers").value = saved.answers ?? "";
  }
  if (relay === "claude") {
    $("home").hidden = true;
    status("Connecting to Claude…");
    backend = window.claude?.use ? await claudeBackend() : null;
    status("");
    if (!backend) return closed("This private test page only works when it's opened in Claude.");
  } else if (!relay) {
    return closed("The finder isn't open yet. The rest of the catalog is.");
  } else if (!code) {
    return closed("The finder is by invitation for now. Open it with the link you were sent.");
  } else backend = relayBackend();
  $("step1").hidden = false;
  draw();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ state, situation: $("situation").value, answers: $("answers").value }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
