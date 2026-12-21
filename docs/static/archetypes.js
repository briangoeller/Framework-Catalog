// Framework Catalog — archetype explorer.
// Reads data/archetypes.json (built by tools/build_archetypes.py) and draws
// archetypes, figures and typed edges with D3. No build step.

(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const WIDTH = { high: 2.8, medium: 1.9, low: 1.2, speculative: 0.8 };

  const year = (y) => (y < 0 ? `${-y} BCE` : `${y} CE`);
  function era(e) {
    if (!e) return "";
    const a = e.earliest, b = e.latest;
    let s;
    if (a === b) s = year(a);
    else if (a < 0 && b < 0) s = `${-a}–${-b} BCE`;
    else if (a > 0 && b > 0) s = `${a}–${b} CE`;
    else s = `${year(a)} – ${year(b)}`;
    return s;
  }

  fetch("data/archetypes.json")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(init)
    .catch((err) => {
      $("stats").textContent = "Could not load data/archetypes.json (" + err + "). " +
        "If you opened this file directly from disk, serve the docs/ folder over HTTP instead.";
    });

  function init(data) {
    const s = data.stats;
    $("stats").textContent =
      `${s.archetypes} archetypes · ${s.theories || 0} theories · ${s.figures} figures · ${s.attestations} dated attestations · ` +
      `${s.edges_by_family.historical || 0} historical and ${s.edges_by_family.resemblance || 0} resemblance links · ` +
      `${s.sources} sources · nothing yet reviewed by a person`;

    // ---- Model ------------------------------------------------------------
    const nodes = [];
    const byId = new Map();
    data.archetypes.forEach((a) => {
      const n = Object.assign({}, a, { nt: "archetype" });
      nodes.push(n); byId.set(n.id, n);
    });
    data.figures.forEach((f) => {
      const n = Object.assign({}, f, { nt: "figure" });
      nodes.push(n); byId.set(n.id, n);
    });
    (data.theories || []).forEach((t) => {
      const n = Object.assign({}, t, { nt: "theory" });
      nodes.push(n); byId.set(n.id, n);
    });
    const THEORY_FAM = new Set(["intellectual", "theory-claim"]);
    // Archetypes each theory makes a claim about, for the archetype filter
    const theoryArchs = new Map();
    data.edges.filter((e) => e.family === "theory-claim").forEach((e) => {
      const tgt = byId.get(e.to);
      const archs = tgt && tgt.nt === "figure" ? (tgt.archetypes || []) : [e.to];
      if (!theoryArchs.has(e.from)) theoryArchs.set(e.from, new Set());
      archs.forEach((a) => theoryArchs.get(e.from).add(a));
    });
    const links = [];
    data.figures.forEach((f) => {
      (f.instance_of || []).forEach((i) => {
        links.push({ id: `member:${f.id}:${i.archetype}`, kind: "member", family: "member",
          source: f.id, target: i.archetype, confidence: i.confidence, status: i.status,
          evidence: i.evidence || [], relation: "instance-of" });
      });
    });
    data.edges.forEach((e) => {
      links.push(Object.assign({ kind: "edge" }, e, { source: e.from, target: e.to,
        family: e.family === "classification" ? "member" : e.family }));
    });
    const linkById = new Map(links.map((l) => [l.id, l]));
    const adj = new Map(nodes.map((n) => [n.id, []]));
    links.forEach((l) => { adj.get(l.source).push(l); adj.get(l.target).push(l); });

    $("g-archetype").insertAdjacentHTML("beforeend",
      data.archetypes.map((a) => `<option value="${esc(a.id)}">${esc(a.label)}</option>`).join(""));

    // ---- Drawing ----------------------------------------------------------
    const container = $("graph");
    const width = container.clientWidth || 900;
    const height = container.clientHeight || 700;
    const svg = d3.select(container).insert("svg", ":first-child")
      .attr("viewBox", [-width / 2, -height / 2, width, height])
      .attr("role", "img")
      .attr("aria-label", "Network of archetypes, figures and the historical and resemblance links between them");
    const defs = svg.append("defs");
    [["historical", "--edge-historical"], ["intellectual", "--theory"]].forEach(([fam, colour]) => {
      defs.append("marker").attr("id", "arrow-" + fam)
        .attr("viewBox", "0 -4 8 8").attr("refX", 8).attr("refY", 0)
        .attr("markerWidth", 6).attr("markerHeight", 6).attr("orient", "auto")
        .append("path").attr("d", "M0,-4L8,0L0,4").style("fill", `var(${colour})`);
    });
    const arrowed = (l) => (l.family === "historical" || l.family === "intellectual") && l.directed;

    const world = svg.append("g");
    const axisG = world.append("g").attr("class", "axis hidden");
    const radius = (n) => n.nt === "archetype" ? 0 : n.nt === "theory" ? 12 : 5 + Math.sqrt(n.degree || 0) * 1.6;
    const boxed = (n) => n.nt === "archetype" || n.nt === "theory";

    const linkSel = world.append("g").selectAll("path").data(links).join("path")
      .attr("class", (l) => `edge ${l.family} ${l.status === "proposed" ? "proposed" : ""}`)
      .style("stroke-width", (l) => l.family === "member" ? null : WIDTH[l.confidence] || 1)
      .attr("marker-end", (l) => arrowed(l) ? `url(#arrow-${l.family})` : null);
    const hitSel = world.append("g").selectAll("path").data(links.filter((l) => l.kind === "edge")).join("path")
      .attr("class", "edge-hit");

    const nodeSel = world.append("g").selectAll("g").data(nodes).join("g")
      .attr("class", (n) => ["node", n.nt, n.status === "proposed" ? "proposed" : "",
        n.contested ? "contested" : ""].join(" "));
    nodeSel.filter((n) => n.nt === "figure").append("circle").attr("r", radius);
    const arch = nodeSel.filter(boxed);
    arch.append("text").attr("text-anchor", "middle").attr("y", 4).text((n) => n.label);
    arch.each(function () {
      const g = d3.select(this);
      const b = g.select("text").node().getBBox();
      g.insert("rect", "text").attr("x", b.x - 8).attr("y", b.y - 5)
        .attr("width", b.width + 16).attr("height", b.height + 10).attr("rx", 6);
    });
    nodeSel.filter((n) => n.nt === "figure").append("text")
      .attr("x", (n) => radius(n) + 4).attr("y", 4).text((n) => n.label);

    // ---- Layout -----------------------------------------------------------
    const tScale = d3.scaleLinear().domain([-2600, 2000]).range([-width / 2 + 70, width / 2 - 70]);
    const figX = (n) => n.span ? tScale(n.span[0]) : 0;
    const archX = (a) => {
      const xs = nodes.filter((n) => n.nt === "figure" && (n.archetypes || []).includes(a.id)).map(figX);
      return xs.length ? d3.mean(xs) : 0;
    };
    let mode = "network";
    // Theories sit above the archetypes they interpret.
    function networkY() {
      return d3.forceY((n) => n.nt === "theory" ? -height * 0.5 : 0)
        .strength((n) => n.nt === "theory" ? 0.5 : 0.07);
    }
    const sim = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(links).id((n) => n.id)
        .distance((l) => l.family === "member" ? 70 : 90)
        .strength((l) => l.family === "member" ? 0.5 : 0.15))
      .force("charge", d3.forceManyBody().strength(-260))
      .force("collide", d3.forceCollide().radius((n) => boxed(n) ? 60 : radius(n) + 26))
      .force("x", d3.forceX().strength(0.05))
      .force("y", networkY())
      .stop();
    for (let i = 0; i < 300; i++) sim.tick();
    sim.on("tick", draw);
    draw();

    function setMode(m) {
      mode = m;
      $("l-network").setAttribute("aria-pressed", m === "network");
      $("l-time").setAttribute("aria-pressed", m === "time");
      axisG.classed("hidden", m !== "time");
      container.classList.toggle("time-mode", m === "time");
      if (m === "time") {
        sim.force("x", d3.forceX((n) => n.nt === "figure" ? figX(n)
          : n.nt === "theory" ? tScale(Math.max(-2600, n.era.earliest)) : archX(n)).strength(1));
        sim.force("y", d3.forceY((n) => n.nt === "archetype" ? -height / 2 + 70 : n.nt === "theory" ? -height / 2 - 60 : 0)
          .strength((n) => boxed(n) ? 1 : 0.06));
        sim.force("link").strength((l) => l.family === "member" ? 0.02 : 0.01);
      } else {
        sim.force("x", d3.forceX().strength(0.05));
        sim.force("y", networkY());
        sim.force("link").strength((l) => l.family === "member" ? 0.5 : 0.15);
      }
      sim.alpha(0.9).restart();
    }
    $("l-network").onclick = () => setMode("network");
    $("l-time").onclick = () => setMode("time");

    const axisY = height / 2 - 40;
    const ticks = [-2500, -2000, -1500, -1000, -500, 1, 500, 1000, 1500, 2000];
    axisG.append("line").attr("x1", tScale(-2600)).attr("x2", tScale(2000)).attr("y1", axisY).attr("y2", axisY);
    ticks.forEach((t) => {
      axisG.append("line").attr("x1", tScale(t)).attr("x2", tScale(t)).attr("y1", -height / 2 + 100).attr("y2", axisY)
        .attr("stroke-dasharray", "2 4");
      axisG.append("text").attr("x", tScale(t)).attr("y", axisY + 16).attr("text-anchor", "middle")
        .text(t === 1 ? "1 CE" : year(t));
    });
    axisG.append("text").attr("x", tScale(-2600)).attr("y", axisY + 32)
      .text("Figures placed at their earliest attested date, which is a first record, not an origin.");

    function pathFor(l) {
      const sx = l.source.x, sy = l.source.y, tx = l.target.x, ty = l.target.y;
      if (!arrowed(l)) return `M${sx},${sy}L${tx},${ty}`;
      const dx = tx - sx, dy = ty - sy, len = Math.hypot(dx, dy) || 1;
      const r = radius(l.target) + 3;
      return `M${sx},${sy}L${tx - dx / len * r},${ty - dy / len * r}`;
    }
    function draw() {
      linkSel.attr("d", pathFor);
      hitSel.attr("d", pathFor);
      nodeSel.attr("transform", (n) => `translate(${n.x},${n.y})`);
    }

    nodeSel.call(d3.drag()
      .on("start", (ev, n) => { if (!ev.active) sim.alphaTarget(0.2).restart(); n.fx = n.x; n.fy = n.y; })
      .on("drag", (ev, n) => { n.fx = ev.x; n.fy = ev.y; })
      .on("end", (ev, n) => { if (!ev.active) sim.alphaTarget(0); n.fx = null; n.fy = null; }));

    const zoom = d3.zoom().scaleExtent([0.3, 6]).on("zoom", (ev) => world.attr("transform", ev.transform));
    svg.call(zoom).on("dblclick.zoom", null);
    const initial = d3.zoomIdentity.scale(0.75);
    svg.call(zoom.transform, initial);
    $("z-in").onclick = () => svg.transition().call(zoom.scaleBy, 1.5);
    $("z-out").onclick = () => svg.transition().call(zoom.scaleBy, 1 / 1.5);
    $("z-reset").onclick = () => { clearSelection(); svg.transition().call(zoom.transform, initial); };

    // ---- Tooltip ----------------------------------------------------------
    const tip = $("tooltip");
    function showTip(ev, html) {
      tip.innerHTML = html; tip.style.display = "block"; moveTip(ev);
    }
    function moveTip(ev) {
      const box = container.getBoundingClientRect();
      let x = ev.clientX - box.left + 14, y = ev.clientY - box.top + 14;
      if (x + 310 > box.width) x -= 320;
      tip.style.left = x + "px"; tip.style.top = y + "px";
    }
    const hideTip = () => { tip.style.display = "none"; };
    nodeSel
      .on("mouseenter", (ev, n) => showTip(ev, n.nt === "archetype"
        ? `<strong>${esc(n.label)}</strong><br><span class="t-meta">archetype${n.contested ? " · contested" : ""}</span><br>${esc(n.definition)}`
        : n.nt === "theory"
        ? `<strong>${esc(n.label)}</strong><br><span class="t-meta">theory · ${esc(era(n.era))} · ${esc(n.mechanism)}</span>`
        : `<strong>${esc(n.label)}</strong><br><span class="t-meta">${esc(n.culture.label)}` +
          `${n.span ? " · first attested " + esc(year(n.span[0])) : ""} · ${esc(n.status)}</span>`))
      .on("mousemove", moveTip).on("mouseleave", hideTip)
      .on("click", (ev, n) => { ev.stopPropagation(); selectNode(n.id, false); });
    hitSel
      .on("mouseenter", (ev, l) => showTip(ev, `<strong>${esc(l.source.label)} – ${esc(l.target.label)}</strong><br>` +
        `<span class="t-meta">${esc(l.family)} · ${esc(l.relation)} · ${esc(l.confidence)} · ${esc(l.status)}</span>`))
      .on("mousemove", moveTip).on("mouseleave", hideTip)
      .on("click", (ev, l) => { ev.stopPropagation(); selectEdge(l.id); });
    svg.on("click", () => clearSelection());

    // ---- Filters ----------------------------------------------------------
    const state = { fam: { historical: true, resemblance: true, member: true, intellectual: true, "theory-claim": true },
      archetype: "", proposed: true, theory: true };
    $("t-theory").onchange = (ev) => {
      state.theory = state.fam.intellectual = state.fam["theory-claim"] = ev.target.checked; applyFilters();
    };
    ["historical", "resemblance", "member"].forEach((f) => {
      $("t-" + f).onchange = (ev) => { state.fam[f] = ev.target.checked; applyFilters(); };
    });
    $("g-archetype").onchange = (ev) => { state.archetype = ev.target.value; applyFilters(); };
    $("g-proposed").onchange = (ev) => { state.proposed = ev.target.checked; applyFilters(); };

    function nodeVisible(n) {
      if (n.nt === "theory" && !state.theory) return false;
      if (!state.archetype) return true;
      if (n.nt === "archetype") return n.id === state.archetype;
      if (n.nt === "theory") return (theoryArchs.get(n.id) || new Set()).has(state.archetype);
      return (n.archetypes || []).includes(state.archetype);
    }
    function linkVisible(l) {
      if (!state.fam[l.family]) return false;
      if (!state.proposed && l.status === "proposed") return false;
      return nodeVisible(l.source) && nodeVisible(l.target);
    }
    function applyFilters() {
      nodeSel.classed("hidden", (n) => !nodeVisible(n));
      linkSel.classed("hidden", (l) => !linkVisible(l));
      hitSel.classed("hidden", (l) => !linkVisible(l));
      if (selected) selected.edge ? selectEdge(selected.id) : selectNode(selected.id, false);
    }

    // ---- Selection --------------------------------------------------------
    let selected = null;
    function focus(litNodes, litLinks) {
      container.classList.add("focus-mode");
      nodeSel.classed("lit", (m) => litNodes.has(m.id));
      linkSel.classed("lit", (l) => litLinks.has(l.id));
    }
    function selectNode(id, recenter) {
      const n = byId.get(id);
      if (!n) return;
      selected = { id, edge: false };
      const litN = new Set([id]), litL = new Set();
      adj.get(id).forEach((l) => {
        if (!linkVisible(l)) return;
        litL.add(l.id); litN.add(l.source.id); litN.add(l.target.id);
      });
      focus(litN, litL);
      nodeSel.classed("selected", (m) => m.id === id);
      n.nt === "archetype" ? renderArchetype(n) : n.nt === "theory" ? renderTheory(n) : renderFigure(n);
      if (recenter) {
        const k = Math.max(d3.zoomTransform(svg.node()).k, 1.3);
        svg.transition().duration(600).call(zoom.transform, d3.zoomIdentity.scale(k).translate(-n.x, -n.y));
      }
    }
    function selectEdge(id) {
      const l = linkById.get(id);
      if (!l) return;
      selected = { id, edge: true };
      focus(new Set([l.source.id, l.target.id]), new Set([l.id]));
      nodeSel.classed("selected", false);
      renderEdge(l);
    }
    function clearSelection() {
      selected = null;
      container.classList.remove("focus-mode");
      nodeSel.classed("lit", false).classed("selected", false);
      linkSel.classed("lit", false);
      renderOverview();
    }

    // ---- Panel ------------------------------------------------------------
    const panel = $("panel");
    panel.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-go]");
      if (b) { ev.preventDefault(); const id = b.getAttribute("data-go");
        linkById.has(id) ? selectEdge(id) : selectNode(id, true); }
      if (ev.target.closest("#p-back")) { ev.preventDefault(); clearSelection(); }
    });
    const go = (id, label) => `<button class="linkbtn" data-go="${esc(id)}">${esc(label || (byId.get(id) || {}).label || id)}</button>`;
    const back = `<p class="note"><button class="linkbtn" id="p-back">← Overview</button></p>`;
    const statusTag = (st) => `<span class="tag ${st === "proposed" ? "proposed" : ""}">${esc(st)}</span>`;
    function cite(srcId, extra) {
      const src = data.sources[srcId];
      if (!src) return `<p class="cite">${esc(srcId)}</p>`;
      return `<p class="cite">${esc(src.citation)}${extra ? " — " + esc(extra) : ""}` +
        (src.notes ? `<br><em>${esc(src.notes)}</em>` : "") + `</p>`;
    }
    function edgeLine(l, me) {
      const other = l.source.id === me ? l.target : l.source;
      const dir = arrowed(l) ? (l.source.id === me ? "→ " : "← ") : "";
      return `<li>${dir}${go(other.id)} <span class="tag">${esc(l.relation)}</span>` +
        `<span class="tag">${esc(l.confidence)}</span>${statusTag(l.status)} ${go(l.id, "details")}</li>`;
    }

    function renderFigure(n) {
      const mine = adj.get(n.id).filter((l) => l.kind === "edge");
      const hist = mine.filter((l) => l.family === "historical").map((l) => edgeLine(l, n.id));
      const res = mine.filter((l) => l.family === "resemblance").map((l) => edgeLine(l, n.id));
      const atts = (n.attestations || []).map((a) =>
        `<li><strong>${esc(a.witness.title)}</strong> <span class="tag">${esc(a.witness.medium)}</span>${statusTag(a.status)}<br>` +
        (a.composed ? `Composed ${esc(era(a.composed))} <span class="tag">${esc(a.composed.basis)}</span><br>` : "") +
        (a.witnessed ? `Oldest copy ${esc(era(a.witnessed))} <span class="tag">${esc(a.witnessed.basis)}</span><br>` : "") +
        (a.refers_to ? `Reports events of ${esc(era(a.refers_to))}<br>` : "") +
        `<span class="note">${esc(a.language.label || a.language.iso639_3 || "")}${a.locus ? " · " + esc(a.locus) : ""}` +
        `${(a.motifs || []).length ? " · motifs " + a.motifs.map(esc).join(", ") : ""}</span>` +
        (a.source ? cite(a.source) : "") + (a.notes ? `<p class="note">${esc(a.notes)}</p>` : "") + `</li>`);
      const nms = (n.names || []).map((m) =>
        `<li><strong>${esc(m.form)}</strong>${m.transliteration ? " (" + esc(m.transliteration) + ")" : ""} ` +
        `<span class="tag">${esc(m.language.label || m.language.iso639_3)}</span><span class="tag">${esc(m.name_type)}</span>` +
        (m.gloss ? `<br>“${esc(m.gloss)}”` : "") +
        ((m.etymology || []).length ? `<br><span class="note">from ${m.etymology.map((st) => `${esc(st.form)} (${esc(st.language.label || "")}, ${esc(st.relation)})`).join(" ← ")}</span>` : "") +
        `<br><span class="note">etymology ${esc(m.etymology_status)}</span></li>`);
      const archs = (n.instance_of || []).map((i) => `<li>${go(i.archetype)} <span class="tag">${esc(i.confidence)}</span>${statusTag(i.status)}` +
        (i.evidence || []).map((ev) => cite(ev.source, ev.note)).join("") + `</li>`);
      const block = (t, items) => items.length ? `<h3>${t} (${items.length})</h3><ul>${items.join("")}</ul>` : "";
      panel.innerHTML = back +
        `<h2>${esc(n.label)}</h2>` +
        `<p class="p-meta">${esc(n.culture.label)}${n.region ? " · " + n.region.map((r) => esc(r.label)).join(", ") : ""}` +
        `${n.era ? "<br>" + esc(era(n.era)) : ""} ${statusTag(n.status)}</p>` +
        (n.notes ? `<p class="note">${esc(n.notes)}</p>` : "") +
        dispositionBlock(n.disposition) +
        block("Instance of", archs) + block("Attestations", atts) + block("Names", nms) +
        block("Historical links", hist) + block("Resemblances", res) +
        block("Cited by theories", mine.filter((l) => l.family === "theory-claim").map((l) => edgeLine(l, n.id))) +
        `<p class="note"><code>${esc(n.id)}</code></p>`;
    }

    function dispositionBlock(d) {
      if (!d) return "";
      const tend = (d.tendencies || []).map((t) => `<li>When ${esc(t.when)}: ${esc(t.tends_to)}</li>`).join("");
      return `<h3>Disposition</h3><p>${esc(d.summary)} <span class="tag">${esc(d.bearer)}</span>${statusTag(d.status)}</p>` +
        (tend ? `<ul>${tend}</ul>` : "") +
        ((d.traits || []).length ? `<p class="note">Traits: ${d.traits.map(esc).join(", ")}</p>` : "") +
        ((d.basis || []).length ? `<p class="note">Read from ${d.basis.map(esc).join(", ")}</p>` : "") +
        (d.notes ? `<p class="note">${esc(d.notes)}</p>` : "");
    }

    function renderTheory(t) {
      const mine = adj.get(t.id);
      const lines = (pred) => mine.filter(pred).map((l) => edgeLine(l, t.id));
      const block = (title, items) => items.length ? `<h3>${title} (${items.length})</h3><ul>${items.join("")}</ul>` : "";
      const preds = (t.predicts || []).map((p) => `<li><span class="tag">${esc(p.kind)}</span> ` +
        `${p.archetype ? go(p.archetype) : "every archetype it adopts"}` +
        `${(p.regions || []).length ? " · regions: " + p.regions.map(esc).join(", ") : ""}` +
        `${p.note ? `<br><span class="note">${esc(p.note)}</span>` : ""}</li>`);
      const tests = data.threads.filter((th) => th.key === "theory-tests")
        .flatMap((th) => th.items.filter((x) => x.startsWith("`" + t.id + "`")))
        .map((x) => `<li>${threadItem(x)}</li>`);
      panel.innerHTML = back +
        `<h2>${esc(t.label)}</h2>` +
        `<p class="p-meta">theory · ${esc(era(t.era))} · ${esc(t.mechanism)} ${statusTag(t.status)}<br>` +
        `${esc((t.originators || []).join(", "))}</p>` +
        `<p class="note">Catalog entry: ${esc(t.framework_ref)}</p>` +
        (t.notes ? `<p class="note">${esc(t.notes)}</p>` : "") +
        block("Draws on", lines((l) => l.family === "intellectual" && l.target.id === t.id)) +
        block("Taken up by", lines((l) => l.family === "intellectual" && l.source.id === t.id)) +
        block("Claims", lines((l) => l.family === "theory-claim")) +
        block("Predicts", preds) + block("Tested against the data", tests) +
        ((t.sources || []).length ? `<h3>Sources</h3>${t.sources.map((sid) => cite(sid)).join("")}` : "") +
        `<p class="note"><code>${esc(t.id)}</code></p>`;
    }

    function renderArchetype(a) {
      const figs = nodes.filter((n) => n.nt === "figure" && (n.archetypes || []).includes(a.id))
        .sort((x, y) => (x.span ? x.span[0] : 0) - (y.span ? y.span[0] : 0));
      panel.innerHTML = back +
        `<h2>${esc(a.label)}</h2><p class="p-meta">archetype · ${esc(a.kind)} ${statusTag(a.status)}` +
        (a.contested ? ` <span class="tag proposed">contested category</span>` : "") + `</p>` +
        `<p>${esc(a.definition)}</p>` +
        ((a.diagnostic_traits || []).length ? `<h3>Diagnostic traits</h3><ul>${a.diagnostic_traits.map((t) => `<li>${esc(t.trait)}${t.motif ? ` <span class="tag">${esc(t.motif)}</span>` : ""}</li>`).join("")}</ul>` : "") +
        `<h3>Figures, earliest first (${figs.length})</h3><ul>${figs.map((f) => `<li>${go(f.id)} <span class="note">${esc(f.culture.label)}${f.span ? " · " + esc(year(f.span[0])) : ""}</span></li>`).join("")}</ul>` +
        ((a.sources || []).length ? `<h3>Sources</h3>${a.sources.map((sid) => cite(sid)).join("")}` : "") +
        (a.coined_by ? `<p class="note">Category coined by ${go(a.coined_by)}: tests of that theory on it are circular.</p>` : "") +
        (() => { const th = adj.get(a.id).filter((l) => l.family === "theory-claim").map((l) => edgeLine(l, a.id));
          return th.length ? `<h3>Theories (${th.length})</h3><ul>${th.join("")}</ul>` : ""; })() +
        ((a.framework_refs || []).length ? `<h3>Catalog entries</h3><p>${a.framework_refs.map(esc).join(", ")}</p>` : "") +
        (a.notes ? `<p class="note">${esc(a.notes)}</p>` : "");
    }

    function renderEdge(l) {
      const arrow = arrowed(l) ? "→" : "–";
      panel.innerHTML = back +
        `<h2>${go(l.source.id)} ${arrow} ${go(l.target.id)}</h2>` +
        `<p class="p-meta">${esc(l.family)} · ${esc(l.relation)} · ${esc(l.confidence)} confidence ${statusTag(l.status)}` +
        `${l.method ? " · found by " + esc(l.method) : ""}</p>` +
        (l.notes ? `<p>${esc(l.notes)}</p>` : "") +
        ((l.shared_motifs || []).length ? `<h3>Shared motifs</h3><p>${l.shared_motifs.map((c) => esc(c) + (data.motifs[c] ? " " + esc(data.motifs[c].label) : "")).join(", ")}</p>` : "") +
        `<h3>Evidence (${(l.evidence || []).length})</h3>` +
        ((l.evidence || []).length ? l.evidence.map((ev) => cite(ev.source, ev.note)).join("") : `<p class="note">None yet. This claim is not sourced.</p>`) +
        ((l.counter_evidence || []).length ? `<h3>Counter-evidence (${l.counter_evidence.length})</h3>${l.counter_evidence.map((ev) => cite(ev.source, ev.note)).join("")}` : "") +
        (l.kind === "edge" ? `<p class="note"><code>${esc(l.id)}</code></p>` : "");
    }

    function threadItem(text) {
      // Backticked ids become links when they name a record on the page.
      return esc(text).replace(/`([^`]+)`/g, (m, id) =>
        byId.has(id) || linkById.has(id) ? go(id, id.split(":").pop()) : `<code>${id}</code>`);
    }
    function renderOverview() {
      panel.innerHTML =
        `<h2>Research threads</h2>` +
        `<p class="note">Each list is a fixed query over the data (tools/research_threads.py), so adding records surfaces new threads. ` +
        `Click a node, a line or a name to see its evidence. Use “By date” to place figures on a time axis.</p>` +
        data.threads.map((t, i) =>
          `<details ${i < 3 ? "open" : ""}><summary><strong>${esc(t.title)} (${t.items.length})</strong></summary>` +
          `<p class="note">${esc(t.about)}</p>` +
          (t.items.length ? `<ul>${t.items.map((x) => `<li>${threadItem(x)}</li>`).join("")}</ul>` : `<p class="note">None found.</p>`) +
          `</details>`).join("");
    }
    renderOverview();

    if (location.hash.length > 1) {
      const id = decodeURIComponent(location.hash.slice(1));
      setTimeout(() => (linkById.has(id) ? selectEdge(id) : selectNode(id, true)), 50);
    }
  }
})();
