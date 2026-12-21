// Framework Catalog — lineage graph view.
// Reads data/graph.json (built by tools/build_graph.py) and draws a
// force-directed network with D3. No build step.

(function () {
  "use strict";

  const TYPE_LABEL = {
    hierarchy: "parent → child",
    derived: "source → derived",
    sibling: "sibling",
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  fetch("data/graph.json")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(init)
    .catch((err) => {
      $("stats").textContent = "Could not load data/graph.json (" + err + "). " +
        "If you opened this file directly from disk, serve the docs/ folder over HTTP instead.";
    });

  function init(data) {
    const nodes = data.nodes;
    const edges = data.edges.map((e) => Object.assign({}, e));
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const s = data.stats;

    $("stats").textContent =
      `${s.nodes} entries · ${s.edges} links (${s.edges_by_type.hierarchy || 0} parent/child, ` +
      `${s.edges_by_type.derived || 0} derived, ${s.edges_by_type.sibling || 0} sibling) · ` +
      `${s.cross_discipline_edges} cross-discipline · ${s.isolated_nodes} unlinked`;

    // Adjacency for focus/highlight.
    const adj = new Map(nodes.map((n) => [n.id, []]));
    edges.forEach((e) => {
      adj.get(e.source).push(e);
      adj.get(e.target).push(e);
    });

    // Controls: discipline list and name autocomplete.
    const disciplines = [...new Set(nodes.map((n) => n.discipline).filter(Boolean))].sort();
    $("g-discipline").insertAdjacentHTML("beforeend",
      disciplines.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join(""));
    $("g-names").innerHTML = nodes.map((n) => `<option value="${esc(n.id)}"></option>`).join("");

    // ---- Drawing ----------------------------------------------------------
    const container = $("graph");
    const width = container.clientWidth || 900;
    const height = container.clientHeight || 700;

    const svg = d3.select(container).insert("svg", ":first-child")
      .attr("viewBox", [-width / 2, -height / 2, width, height])
      .attr("role", "img")
      .attr("aria-label", "Network of lineage links between catalog entries");

    const defs = svg.append("defs");
    ["hierarchy", "derived"].forEach((t) => {
      defs.append("marker")
        .attr("id", "arrow-" + t)
        .attr("viewBox", "0 -4 8 8").attr("refX", 8).attr("refY", 0)
        .attr("markerWidth", 6).attr("markerHeight", 6).attr("orient", "auto")
        .append("path").attr("d", "M0,-4L8,0L0,4")
        .style("fill", `var(--edge-${t})`);
    });

    const world = svg.append("g");
    const radius = (n) => 3 + Math.sqrt(n.degree) * 1.8;

    const edgeSel = world.append("g").selectAll("path")
      .data(edges).join("path")
      .attr("class", (e) => [
        "edge", e.type,
        (e.type !== "derived" && !e.reciprocal) ? "one-sided" : "",
        e.alias_match ? "alias" : "",
      ].join(" "))
      .attr("marker-end", (e) => e.type === "sibling" ? null : `url(#arrow-${e.type})`);

    const nodeSel = world.append("g").selectAll("g")
      .data(nodes).join("g")
      .attr("class", (n) => "node" + (n.needs_verification ? " flagged" : "") + (n.degree >= 12 ? " hub" : ""));
    nodeSel.append("circle").attr("r", radius);
    nodeSel.append("text")
      .attr("x", (n) => radius(n) + 3).attr("y", 3.5)
      .text((n) => n.id);

    // ---- Layout -----------------------------------------------------------
    const sim = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(edges).id((n) => n.id)
        .distance((e) => e.type === "sibling" ? 40 : 55)
        .strength((e) => e.type === "sibling" ? 0.25 : 0.6))
      .force("charge", d3.forceManyBody().strength(-45).distanceMax(400))
      .force("collide", d3.forceCollide().radius((n) => radius(n) + 2))
      .force("x", d3.forceX().strength(0.04))
      .force("y", d3.forceY().strength(0.06))
      .stop();
    // Settle most of the layout before the first paint so it doesn't jump around.
    for (let i = 0; i < 260; i++) sim.tick();
    sim.on("tick", draw).alpha(0.05).restart();
    draw();

    function draw() {
      edgeSel.attr("d", (e) => {
        const sx = e.source.x, sy = e.source.y, tx = e.target.x, ty = e.target.y;
        if (e.type === "sibling") return `M${sx},${sy}L${tx},${ty}`;
        // Stop the arrow at the target circle's edge.
        const dx = tx - sx, dy = ty - sy, len = Math.hypot(dx, dy) || 1;
        const r = radius(e.target) + 2;
        return `M${sx},${sy}L${tx - dx / len * r},${ty - dy / len * r}`;
      });
      nodeSel.attr("transform", (n) => `translate(${n.x},${n.y})`);
    }

    // Drag nodes.
    nodeSel.call(d3.drag()
      .on("start", (ev, n) => { if (!ev.active) sim.alphaTarget(0.2).restart(); n.fx = n.x; n.fy = n.y; })
      .on("drag", (ev, n) => { n.fx = ev.x; n.fy = ev.y; })
      .on("end", (ev, n) => { if (!ev.active) sim.alphaTarget(0); n.fx = null; n.fy = null; }));

    // Zoom & pan. Show every label once zoomed in far enough.
    const zoom = d3.zoom().scaleExtent([0.2, 8]).on("zoom", (ev) => {
      world.attr("transform", ev.transform);
      container.classList.toggle("labels-all", ev.transform.k >= 2.2);
    });
    svg.call(zoom).on("dblclick.zoom", null);
    const initial = d3.zoomIdentity.scale(0.75);
    svg.call(zoom.transform, initial);
    $("z-in").onclick = () => svg.transition().call(zoom.scaleBy, 1.5);
    $("z-out").onclick = () => svg.transition().call(zoom.scaleBy, 1 / 1.5);
    $("z-reset").onclick = () => { clearSelection(); svg.transition().call(zoom.transform, initial); };

    // ---- Tooltip ----------------------------------------------------------
    const tip = $("tooltip");
    nodeSel
      .on("mouseenter", (ev, n) => {
        tip.innerHTML = `<strong>${esc(n.id)}</strong><br><span class="t-meta">${esc(n.discipline)} · ` +
          `${n.degree} link${n.degree === 1 ? "" : "s"}${n.needs_verification ? " · flagged" : ""}</span>` +
          (n.summary ? `<br>${esc(n.summary)}` : "");
        tip.style.display = "block";
      })
      .on("mousemove", (ev) => {
        const box = container.getBoundingClientRect();
        let x = ev.clientX - box.left + 14, y = ev.clientY - box.top + 14;
        if (x + 290 > box.width) x -= 300;
        tip.style.left = x + "px"; tip.style.top = y + "px";
      })
      .on("mouseleave", () => { tip.style.display = "none"; })
      .on("click", (ev, n) => { ev.stopPropagation(); select(n.id, false); });
    svg.on("click", () => clearSelection());

    // ---- Filters ----------------------------------------------------------
    const state = { types: { hierarchy: true, derived: true, sibling: true }, discipline: "", cross: false, hideIsolated: false };
    ["hierarchy", "derived", "sibling"].forEach((t) => {
      $("t-" + t).onchange = (ev) => { state.types[t] = ev.target.checked; applyFilters(); };
    });
    $("g-discipline").onchange = (ev) => { state.discipline = ev.target.value; applyFilters(); };
    $("g-cross").onchange = (ev) => { state.cross = ev.target.checked; applyFilters(); };
    $("g-isolated").onchange = (ev) => { state.hideIsolated = ev.target.checked; applyFilters(); };

    function edgeVisible(e) {
      if (!state.types[e.type]) return false;
      if (state.cross && !e.cross_discipline) return false;
      if (state.discipline &&
          e.source.discipline !== state.discipline && e.target.discipline !== state.discipline) return false;
      return true;
    }

    function applyFilters() {
      const visibleDeg = new Map();
      edgeSel.classed("hidden", (e) => {
        const v = edgeVisible(e);
        if (v) {
          visibleDeg.set(e.source.id, (visibleDeg.get(e.source.id) || 0) + 1);
          visibleDeg.set(e.target.id, (visibleDeg.get(e.target.id) || 0) + 1);
        }
        return !v;
      });
      const narrowing = state.cross || state.discipline || state.hideIsolated;
      nodeSel.classed("hidden", (n) => {
        if (state.discipline && n.discipline !== state.discipline && !visibleDeg.get(n.id)) return true;
        if (narrowing && state.cross && !visibleDeg.get(n.id)) return true;
        if (state.hideIsolated && !visibleDeg.get(n.id)) return true;
        return false;
      });
      if (selected) select(selected, false);
    }

    // ---- Selection & side panel --------------------------------------------
    let selected = null;

    function select(id, recenter) {
      const n = byId.get(id);
      if (!n) return;
      selected = id;
      const lit = new Set([id]);
      const litEdges = new Set();
      adj.get(id).forEach((e) => {
        if (!edgeVisible(e)) return;
        litEdges.add(e);
        lit.add(e.source.id); lit.add(e.target.id);
      });
      container.classList.add("focus-mode");
      nodeSel.classed("lit", (m) => lit.has(m.id)).classed("selected", (m) => m.id === id);
      edgeSel.classed("lit", (e) => litEdges.has(e));
      renderEntryPanel(n);
      if (recenter) {
        const k = Math.max(d3.zoomTransform(svg.node()).k, 1.6);
        svg.transition().duration(600).call(zoom.transform, d3.zoomIdentity.scale(k).translate(-n.x, -n.y));
      }
    }

    function clearSelection() {
      selected = null;
      $("g-search").value = "";
      container.classList.remove("focus-mode");
      nodeSel.classed("lit", false).classed("selected", false);
      edgeSel.classed("lit", false);
      renderOverviewPanel();
    }

    $("g-search").addEventListener("change", (ev) => {
      const v = ev.target.value.trim();
      const hit = byId.get(v) || nodes.find((n) => n.id.toLowerCase() === v.toLowerCase());
      if (hit) select(hit.id, true);
    });

    const panel = $("panel");
    panel.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-go]");
      if (b) { ev.preventDefault(); select(b.getAttribute("data-go"), true); }
    });

    const go = (id) => `<button class="linkbtn" data-go="${esc(id)}">${esc(id)}</button>`;

    function renderEntryPanel(n) {
      const groups = { parents: [], children: [], sources: [], derived: [], siblings: [] };
      adj.get(n.id).forEach((e) => {
        const other = e.source.id === n.id ? e.target : e.source;
        const tags = [];
        if (e.type !== "derived" && !e.reciprocal) tags.push(`<span class="tag" title="Only ${esc(e.asserted_by[0])} lists this link">one-sided</span>`);
        if (e.alias_match) tags.push(`<span class="tag" title="Matched through an alias, not the exact name: ${esc((e.alias_refs || []).join(", "))}">alias match</span>`);
        if (e.cross_discipline) tags.push(`<span class="tag">${esc(other.discipline)}</span>`);
        const item = `<li>${go(other.id)}${tags.join("")}</li>`;
        if (e.type === "hierarchy") (e.source.id === n.id ? groups.children : groups.parents).push(item);
        else if (e.type === "derived") (e.source.id === n.id ? groups.derived : groups.sources).push(item);
        else groups.siblings.push(item);
      });
      const block = (title, items) => items.length ? `<h3>${title} (${items.length})</h3><ul>${items.join("")}</ul>` : "";
      const unresolved = data.unresolved.filter((u) => u.from === n.id);
      panel.innerHTML =
        `<p class="note"><button class="linkbtn" id="p-back">← Overview</button></p>` +
        `<h2>${esc(n.id)}</h2>` +
        `<p class="p-meta">${esc(n.type)} · ${esc(n.discipline)} · ${esc(n.band)}` +
        (n.year ? `<br>${esc(n.year)}` : "") + `</p>` +
        (n.needs_verification ? `<p class="note" style="color:var(--flag)">⚑ Flagged for verification in the catalog.</p>` : "") +
        `<p>${esc(n.summary)}</p>` +
        `<p><a href="entries/${esc(n.slug)}.html">Open full entry →</a></p>` +
        block("Parents", groups.parents) +
        block("Children", groups.children) +
        block("Derived from", groups.sources) +
        block("Gave rise to", groups.derived) +
        block("Siblings", groups.siblings) +
        (unresolved.length ? `<h3>Names not in the catalog</h3><ul>${unresolved.map((u) => `<li>${esc(u.ref)} <span class="tag">${esc(u.field)}</span></li>`).join("")}</ul>` : "") +
        (n.degree === 0 ? `<p class="note">No lineage links recorded for this entry.</p>` : "");
      $("p-back").onclick = (ev) => { ev.stopPropagation(); clearSelection(); };
    }

    function renderOverviewPanel() {
      const cross = edges.filter((e) => e.cross_discipline && e.type !== "sibling");
      const crossSib = edges.filter((e) => e.cross_discipline && e.type === "sibling");
      const oneSidedH = edges.filter((e) => e.type === "hierarchy" && !e.reciprocal);
      const isolated = nodes.filter((n) => n.degree === 0);
      const hubs = [...nodes].sort((a, b) => b.degree - a.degree).slice(0, 10);
      const row = (e) => `<tr><td>${go(e.source.id)}<br><span class="note">${esc(e.source.discipline)}</span></td>` +
        `<td>${e.type === "sibling" ? "—" : "→"}</td>` +
        `<td>${go(e.target.id)}<br><span class="note">${esc(e.target.discipline)}</span></td></tr>`;
      const table = (rows) => `<table class="threads"><thead><tr><th>From</th><th></th><th>To</th></tr></thead><tbody>${rows.map(row).join("")}</tbody></table>`;

      panel.innerHTML =
        `<h2>Threads to follow</h2>` +
        `<p class="note">Click a node or a name to focus it. These lists are the table view of the graph and ` +
        `the places where the data itself suggests further research.</p>` +
        `<h3>Most-connected entries</h3><ul>${hubs.map((n) => `<li>${go(n.id)} <span class="note">${n.degree}</span></li>`).join("")}</ul>` +
        `<details open><summary><h3 style="display:inline">Cross-discipline lineage (${cross.length})</h3></summary>` +
        `<p class="note">Parent/child or derivation links that cross a discipline boundary: where ideas migrated.</p>${table(cross)}</details>` +
        `<details><summary><h3 style="display:inline">Cross-discipline siblings (${crossSib.length})</h3></summary>` +
        `<p class="note">Entries the catalog calls siblings although they come from different disciplines: candidate “likeness” links.</p>${table(crossSib)}</details>` +
        `<details><summary><h3 style="display:inline">One-sided parent/child claims (${oneSidedH.length})</h3></summary>` +
        `<p class="note">Only one of the two entries records the link. Either the other entry is incomplete or the claim needs checking.</p>${table(oneSidedH)}</details>` +
        `<details><summary><h3 style="display:inline">Unlinked entries (${isolated.length})</h3></summary>` +
        `<ul>${isolated.map((n) => `<li>${go(n.id)} <span class="note">${esc(n.discipline)}</span></li>`).join("")}</ul></details>` +
        `<details><summary><h3 style="display:inline">Names not in the catalog (${data.unresolved.length})</h3></summary>` +
        `<ul>${data.unresolved.map((u) => `<li>${esc(u.ref)} <span class="note">from ${go(u.from)} (${esc(u.field)})</span></li>`).join("")}</ul></details>`;
    }

    renderOverviewPanel();

    // Deep link: graph.html#Entry%20Name selects that entry.
    if (location.hash.length > 1) {
      const id = decodeURIComponent(location.hash.slice(1));
      if (byId.has(id)) setTimeout(() => select(id, true), 50);
    }
  }
})();
