// Framework Catalog — archetype explorer.
// Reads data/archetypes.json (built by tools/build_archetypes.py) and draws
// archetypes, figures and typed edges with D3. No build step.
// Three layouts: Bands (theories, archetypes and figures in three rows, each
// row ordered by date or by origin), Network (force layout) and By date.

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

  // The build stamps this script's URL with ?v=<content hash>; pass it on so
  // a new build never pairs this script with a cached older data file.
  const VERSION = ((document.currentScript && document.currentScript.src) || "").split("?v=")[1] || "";
  fetch("data/archetypes.json" + (VERSION ? "?v=" + VERSION : ""))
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
    const bandG = world.append("g").attr("class", "bands hidden");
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
    const figLabel = nodeSel.filter((n) => n.nt === "figure").append("text")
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

    // ---- Bands layout -----------------------------------------------------
    // Three rows: theories on top, archetypes in the middle, figures at the
    // bottom. Each row has its own order (see the Order controls).
    const BAND_Y = { theory: -520, archetype: 0, figure: 460 };
    const FIG_DX = 20, GROUP_GAP = 46;
    const regionIdx = new Map((data.regions || []).map((r, i) => [r.id, i]));
    const regionLabel = new Map((data.regions || []).map((r) => [r.id, r.label]));
    const regionContinent = new Map((data.regions || []).map((r) => [r.id, r.continent]));
    const CONTINENTS = ["Africa", "Asia", "Europe", "North America", "South America", "Oceania"];
    const firstDate = (n) => n.span ? n.span[0] : Infinity;
    const figsOf = new Map(data.archetypes.map((a) => [a.id, []]));
    nodes.filter((n) => n.nt === "figure").forEach((f) =>
      (f.archetypes || []).forEach((a) => figsOf.has(a) && figsOf.get(a).push(f)));
    figsOf.forEach((fs) => fs.sort((x, y) => firstDate(x) - firstDate(y)));
    const earliestFig = (a) => (figsOf.get(a.id) || [])[0];
    const byDate = (f) => (x, y) => d3.ascending(f(x), f(y)) || d3.ascending(x.label, y.label);
    const regionOf = (id) => id == null ? { key: "~", rank: 999, label: "Region not recorded" }
      : { key: id, rank: regionIdx.has(id) ? regionIdx.get(id) : 998, label: regionLabel.get(id) || id };
    const continentOf = (id) => {
      const c = id == null ? null : regionContinent.get(id);
      return c ? { key: c, rank: CONTINENTS.includes(c) ? CONTINENTS.indexOf(c) : 98, label: c }
        : { key: "~", rank: 999, label: "Continent not recorded" };
    };
    // Each order returns a sort and, when grouping, a group for each node.
    const ORDERS = {
      theory: {
        date: { sort: byDate((t) => t.era ? t.era.earliest : Infinity) },
        origin: {
          sort: byDate((t) => t.era ? t.era.earliest : Infinity),
          group: (t) => t.origin_discipline
            ? { key: t.origin_discipline, label: t.origin_discipline }
            : { key: "~", label: "Discipline not recorded" },
        },
      },
      archetype: {
        date: { sort: byDate((a) => { const f = earliestFig(a); return f ? firstDate(f) : Infinity; }) },
        origin: {
          sort: byDate((a) => { const f = earliestFig(a); return f ? firstDate(f) : Infinity; }),
          group: (a) => { const f = earliestFig(a); return regionOf(f ? f.culture_region : null); },
        },
        continent: {
          sort: byDate((a) => { const f = earliestFig(a); return f ? firstDate(f) : Infinity; }),
          group: (a) => { const f = earliestFig(a); return continentOf(f ? f.culture_region : null); },
        },
        size: { sort: (x, y) => (figsOf.get(y.id) || []).length - (figsOf.get(x.id) || []).length || d3.ascending(x.label, y.label) },
      },
      figure: {
        date: { sort: byDate(firstDate) },
        origin: { sort: byDate(firstDate), group: (f) => regionOf(f.culture_region) },
        continent: { sort: byDate(firstDate), group: (f) => continentOf(f.culture_region) },
      },
    };
    const order = { theory: "date", archetype: "date", figure: "date" };

    // Place one row: sort, split into groups, return x for each node and the
    // groups' extents. Group order: by rank when given, else by label.
    function placeRow(items, ord, dx) {
      const o = ORDERS[items[0].nt][ord];
      const sorted = items.slice().sort(o.sort);
      let groups;
      if (o.group) {
        const m = new Map();
        sorted.forEach((n) => {
          const g = o.group(n);
          if (!m.has(g.key)) m.set(g.key, Object.assign({ items: [] }, g));
          m.get(g.key).items.push(n);
        });
        groups = [...m.values()].sort((a, b) =>
          (a.rank != null ? d3.ascending(a.rank, b.rank) : 0) || d3.ascending(a.key === "~", b.key === "~") ||
          d3.ascending(a.label, b.label));
      } else groups = [{ key: "", label: "", items: sorted }];
      let x = 0;
      groups.forEach((g, gi) => {
        if (gi) x += GROUP_GAP;
        g.x0 = x;
        g.items.forEach((n, i) => { n.bx = x; if (i < g.items.length - 1) x += dx; });
        g.x1 = x;
        x += dx;
      });
      const w = x - dx;
      items.forEach((n) => { n.bx -= w / 2; });
      groups.forEach((g) => { g.x0 -= w / 2; g.x1 -= w / 2; });
      return { width: w, groups };
    }
    let bandWidth = 0;
    function layoutBands() {
      const of = (t) => nodes.filter((n) => n.nt === t);
      const figs = placeRow(of("figure"), order.figure, FIG_DX);
      bandWidth = figs.width;
      // Spread the upper rows over the same width as the figures.
      const nA = of("archetype").length, nT = of("theory").length;
      const arch = placeRow(of("archetype"), order.archetype,
        Math.max(64, (figs.width - GROUP_GAP * 8) / Math.max(1, nA - 1)));
      const thy = placeRow(of("theory"), order.theory,
        Math.max(220, (figs.width - GROUP_GAP * 6) / Math.max(1, nT - 1)));
      bandWidth = Math.max(figs.width, arch.width, thy.width);
      // Archetype boxes cycle through three rows so their labels fit.
      const archSorted = of("archetype").sort((a, b) => a.bx - b.bx);
      archSorted.forEach((a, i) => { a.by = BAND_Y.archetype + ((i % 3) - 1) * 34; });
      of("theory").forEach((t) => { t.by = BAND_Y.theory; });
      of("figure").forEach((f) => { f.by = BAND_Y.figure; });
      drawBandDecor({ theory: thy, archetype: arch, figure: figs });
    }
    const BAND_TITLE = {
      theory: ["Theories", { date: "by date", origin: "by discipline of origin" }],
      archetype: ["Archetypes", { date: "by earliest attested figure", continent: "by continent of earliest figure",
        origin: "by region of earliest figure", size: "by number of figures" }],
      figure: ["Figures", { date: "by first attested date, left to right", continent: "by continent, then date",
        origin: "by culture region, then date" }],
    };
    function drawBandDecor(rows) {
      bandG.selectAll("*").remove();
      const left = -bandWidth / 2 - 130;
      Object.entries(rows).forEach(([t, row]) => {
        const y = BAND_Y[t];
        bandG.append("text").attr("class", "band-title").attr("x", left).attr("y", y - 4)
          .attr("text-anchor", "end").text(BAND_TITLE[t][0]);
        bandG.append("text").attr("class", "band-sub").attr("x", left).attr("y", y + 12)
          .attr("text-anchor", "end").text(BAND_TITLE[t][1][order[t]]);
        if (row.groups.length < 2) return;
        // Groups: a dashed rule before each one and a label over it.
        const top = t === "figure" ? y - 40 : y - 80;
        row.groups.forEach((g, i) => {
          if (i) bandG.append("line").attr("class", "group-rule")
            .attr("x1", g.x0 - GROUP_GAP / 2).attr("x2", g.x0 - GROUP_GAP / 2)
            .attr("y1", top).attr("y2", t === "figure" ? y + 210 : y + 76);
          if (row.groups.length <= 8) {
            // Few groups (continents, disciplines): a bracket and a label under the row.
            const yb = t === "figure" ? y + 200 : y + 66;
            bandG.append("line").attr("class", "group-bracket")
              .attr("x1", g.x0 - 8).attr("x2", g.x1 + 8).attr("y1", yb).attr("y2", yb);
            bandG.append("text").attr("class", "group-label big").attr("x", (g.x0 + g.x1) / 2).attr("y", yb + 26)
              .attr("text-anchor", "middle").text(`${g.label} (${g.items.length})`);
          } else if (t === "figure") {
            // Figure groups can be one dot wide: label them vertically in the gap.
            bandG.append("text").attr("class", "group-label")
              .attr("transform", `translate(${g.x0 - 10},${y + 14}) rotate(90)`)
              .attr("text-anchor", "start").text(g.label);
          } else {
            bandG.append("text").attr("class", "group-label")
              .attr("x", g.x0 - 6).attr("y", top + 10 + (i % 2) * 14).text(g.label);
          }
        });
      });
    }

    let anim = null;
    function moveTo(target, ms) {
      if (anim) anim.stop();
      const from = nodes.map((n) => [n.x, n.y]);
      const to = nodes.map(target);
      if (!ms) { nodes.forEach((n, i) => { n.x = to[i][0]; n.y = to[i][1]; }); draw(); return; }
      const ease = d3.easeCubicInOut;
      anim = d3.timer((el) => {
        const k = ease(Math.min(1, el / ms));
        nodes.forEach((n, i) => { n.x = from[i][0] + (to[i][0] - from[i][0]) * k; n.y = from[i][1] + (to[i][1] - from[i][1]) * k; });
        draw();
        if (k >= 1) { anim.stop(); anim = null; }
      });
    }
    let netPos = null; // network positions, restored when leaving Bands
    function fitBands(ms) {
      const w = container.clientWidth || width, h = container.clientHeight || height;
      // Content runs from the band titles on the left to the last figure, and
      // from the theory row to the bottom of the rotated figure labels.
      const x0 = -bandWidth / 2 - 420, x1 = bandWidth / 2 + 130, y0 = BAND_Y.theory - 110, y1 = BAND_Y.figure + 240;
      const k = Math.min(w / (x1 - x0), h / (y1 - y0), 1.2);
      const t = d3.zoomIdentity.scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
      ms ? svg.transition().duration(ms).call(zoom.transform, t) : svg.call(zoom.transform, t);
    }

    function setMode(m, ms = 700) {
      const prev = mode;
      mode = m;
      ["bands", "network", "time"].forEach((x) => $("l-" + x).setAttribute("aria-pressed", m === x));
      axisG.classed("hidden", m !== "time");
      bandG.classed("hidden", m !== "bands");
      container.classList.toggle("time-mode", m === "time");
      container.classList.toggle("bands-mode", m === "bands");
      $("order-controls").classList.toggle("bands-off", m !== "bands");
      ["o-theory", "o-archetype", "o-figure"].forEach((id) => { $(id).disabled = m !== "bands"; });
      figLabel.attr("transform", m === "bands" ? "rotate(90)" : null)
        .attr("y", m === "bands" ? 3.5 : 4);
      if (m === "bands") {
        sim.stop();
        if (prev !== "bands") netPos = nodes.map((n) => [n.x, n.y]);
        layoutBands();
        moveTo((n) => [n.bx, n.by], ms);
        fitBands(ms);
        return;
      }
      if (anim) { anim.stop(); anim = null; }
      if (prev === "bands" && netPos) nodes.forEach((n, i) => { n.x = netPos[i][0]; n.y = netPos[i][1]; });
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
      if (prev === "bands") svg.transition().duration(ms).call(zoom.transform, initial);
      sim.alpha(0.9).restart();
    }
    $("l-bands").onclick = () => setMode("bands");
    $("l-network").onclick = () => setMode("network");
    $("l-time").onclick = () => setMode("time");
    ["theory", "archetype", "figure"].forEach((t) => {
      $("o-" + t).onchange = (ev) => { order[t] = ev.target.value; if (mode === "bands") setMode("bands"); };
    });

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
      if (mode === "bands" && l.source.nt === l.target.nt) {
        // Links within a row are drawn as arcs over it, higher for longer spans.
        const h = Math.min(Math.abs(tx - sx) * 0.35 + 12, l.source.nt === "figure" ? 200 : 140);
        return `M${sx},${sy}Q${(sx + tx) / 2},${Math.min(sy, ty) - h * 2} ${tx},${ty}`;
      }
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
      .filter((ev) => mode !== "bands" && !ev.button)
      .on("start", (ev, n) => { if (!ev.active) sim.alphaTarget(0.2).restart(); n.fx = n.x; n.fy = n.y; })
      .on("drag", (ev, n) => { n.fx = ev.x; n.fy = ev.y; })
      .on("end", (ev, n) => { if (!ev.active) sim.alphaTarget(0); n.fx = null; n.fy = null; }));

    const zoom = d3.zoom().scaleExtent([0.12, 6]).on("zoom", (ev) => world.attr("transform", ev.transform));
    svg.call(zoom).on("dblclick.zoom", null);
    const initial = d3.zoomIdentity.scale(0.75);
    svg.call(zoom.transform, initial);
    $("z-in").onclick = () => svg.transition().call(zoom.scaleBy, 1.5);
    $("z-out").onclick = () => svg.transition().call(zoom.scaleBy, 1 / 1.5);
    $("z-reset").onclick = () => { clearSelection(); mode === "bands" ? fitBands(500) : svg.transition().call(zoom.transform, initial); };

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
      archetype: "", proposed: true, show: { theory: true, archetype: true, figure: true } };
    $("t-theory").onchange = (ev) => {
      state.fam.intellectual = state.fam["theory-claim"] = ev.target.checked; applyFilters();
    };
    // Node types toggle independently; a link shows only if both ends show.
    ["theory", "archetype", "figure"].forEach((t) => {
      $("n-" + t).onchange = (ev) => { state.show[t] = ev.target.checked; applyFilters(); };
    });
    ["historical", "resemblance", "member"].forEach((f) => {
      $("t-" + f).onchange = (ev) => { state.fam[f] = ev.target.checked; applyFilters(); };
    });
    $("g-archetype").onchange = (ev) => { state.archetype = ev.target.value; applyFilters(); };
    $("g-proposed").onchange = (ev) => { state.proposed = ev.target.checked; applyFilters(); };

    function nodeVisible(n) {
      if (!state.show[n.nt]) return false;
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
      // In Bands a node's links span the whole width, so keep the overview.
      if (recenter && mode !== "bands") {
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
      const outside = data.threads.filter((th) => th.key === "outside-tests")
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
        block("Tested on outside data", outside) +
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
        `Click a node, a line or a name to see its evidence. “Bands” puts theories, archetypes and figures in three rows, each ordered by date or by origin; “Network” clusters by links; “By date” places figures on a time axis.</p>` +
        data.threads.map((t, i) =>
          `<details ${i < 3 ? "open" : ""}><summary><strong>${esc(t.title)} (${t.items.length})</strong></summary>` +
          `<p class="note">${esc(t.about)}</p>` +
          (t.items.length ? `<ul>${t.items.map((x) => `<li>${threadItem(x)}</li>`).join("")}</ul>` : `<p class="note">None found.</p>`) +
          `</details>`).join("");
    }
    renderOverview();
    setMode("bands", 0);

    if (location.hash.length > 1) {
      const id = decodeURIComponent(location.hash.slice(1));
      setTimeout(() => (linkById.has(id) ? selectEdge(id) : selectNode(id, true)), 50);
    }
  }
})();
