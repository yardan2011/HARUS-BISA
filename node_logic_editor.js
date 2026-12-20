// =========================================================
// VISUAL NODE + EVENT SHEET & DIALOGUE STUDIO (KOTAK 1/6)
// =========================================================
(function initNodeLogicStudioUltraLight() {
  const NODE_PLOT_PREFIX = "GTA_SANDBOX_NODES_PLOT_";
  window.daftarDialogGraph = [];
  window.dialogGraphAktifId = null;

  let _lastNodePlotId = null;
  let _nodeSelectedId = null;
  let _nodeDragging = null;
  let _wireDraft = null;
  let _pan = { x: 40, y: 40, zoom: 1, panning: false, sx: 0, sy: 0 };

  const TEMA_CAT = {
    event: { head: "#064e3b", border: "#10b981" },
    condition: { head: "#78350f", border: "#f59e0b" },
    action: { head: "#1e3a8a", border: "#38bdf8" },
    dialogue: { head: "#581c87", border: "#c084fc" }
  };

  const KATALOG_NODE = {
    on_proximity: { cat: "event", title: "Ev: Jarak / Sentuh", defData: { targetName: "NPC #1", radius: 4.5, triggerMode: "enter" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    on_key: { cat: "event", title: "Ev: Tekan Tombol", defData: { keyCode: "KeyF", targetName: "", radius: 0 }, defOutputs: [{ id: "out_0", label: "Next" }] },
    on_start: { cat: "event", title: "Ev: Mulai Plot", defData: { delaySec: 0.5 }, defOutputs: [{ id: "out_0", label: "Next" }] },
    on_timer: { cat: "event", title: "Ev: Timer Loop", defData: { intervalSec: 2.0 }, defOutputs: [{ id: "out_0", label: "Tick" }] },
    on_switch: { cat: "event", title: "Ev: Saklar / Tombol 3D", defData: { switchName: "Saklar1", mode: "on" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    check_var: { cat: "condition", title: "Cek: Uang / Variabel", defData: { scope: "uang", varName: "Koin", op: ">=", value: "100" }, defOutputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] },
    check_dist: { cat: "condition", title: "Cek: Jarak Target", defData: { targetName: "NPC #1", op: "<=", radius: 5.0 }, defOutputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] },
    check_obj: { cat: "condition", title: "Cek: Status Objek", defData: { targetName: "Pintu1", prop: "visible", expected: "true" }, defOutputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] },
    act_transform: { cat: "action", title: "Act: Gerak / Putar", defData: { targetName: "Pintu1", mode: "add_pos", x: 0, y: 4, z: 0 }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_appearance: { cat: "action", title: "Act: Warna / Tampil", defData: { targetName: "Pintu1", visible: "toggle", color: "#22c55e", collision: "keep" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_var: { cat: "action", title: "Act: Ubah Uang / Var", defData: { scope: "uang", varName: "Koin", op: "add", value: "50" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_fx_anim: { cat: "action", title: "Act: Anim / FX / TP", defData: { animName: "", soundFreq: 660, explodeTarget: "", tpX: "", tpY: "", tpZ: "" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_spawn: { cat: "action", title: "Act: Spawn Objek", defData: { jenis: "part_block", x: 0, y: 2, z: 0, color: "#38bdf8", anchored: true }, defOutputs: [{ id: "out_0", label: "Next" }] },
    npc_dialogue: {
      cat: "dialogue", title: "Dialogue Tree (NPC)",
      defData: {
        speaker: "Penjaga Kota",
        text: "Halo! Pilih bantuan yang kamu butuhkan:",
        animName: "Emote Lambaian",
        choices: [
          { label: "Terima Modal (+$250)", rewardMoney: 250, varName: "", accId: "" },
          { label: "Tutup", rewardMoney: 0, varName: "", accId: "" }
        ]
      },
      defOutputs: [{ id: "out_0", label: "Opsi 1" }, { id: "out_1", label: "Opsi 2" }]
    }
  };
  // =========================================================
  // VISUAL NODE + EVENT SHEET & DIALOGUE STUDIO (KOTAK 2/6)
  // =========================================================
  function getKeyNodesPlot(pid) {
    const id = pid || (typeof plotAktifId !== "undefined" ? plotAktifId : null);
    return NODE_PLOT_PREFIX + (id || "default");
  }

  function buatGraphDefault(nama) {
    const uid = Date.now() + "_" + Math.floor(Math.random() * 999);
    const n1 = "nd_" + uid + "_1";
    const n2 = "nd_" + uid + "_2";
    return {
      id: "graph_" + uid,
      nama: nama || "Sistem & Dialog #1",
      aktif: true,
      nodes: [
        { id: n1, cat: "event", type: "on_proximity", x: 40, y: 70, data: JSON.parse(JSON.stringify(KATALOG_NODE.on_proximity.defData)), outputs: JSON.parse(JSON.stringify(KATALOG_NODE.on_proximity.defOutputs)) },
        { id: n2, cat: "dialogue", type: "npc_dialogue", x: 310, y: 70, data: JSON.parse(JSON.stringify(KATALOG_NODE.npc_dialogue.defData)), outputs: JSON.parse(JSON.stringify(KATALOG_NODE.npc_dialogue.defOutputs)) }
      ],
      wires: [{ fromNode: n1, fromPort: "out_0", toNode: n2 }]
    };
  }

  window.getGraphAktif = function () {
    return window.daftarDialogGraph.find(g => g.id === window.dialogGraphAktifId) || window.daftarDialogGraph[0] || null;
  };

  window.simpanDialogGraphs = function () {
    const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
    if (pid) localStorage.setItem(getKeyNodesPlot(pid), JSON.stringify(window.daftarDialogGraph));
  };

  window.muatDialogGraphsPlot = function (pid) {
    const id = pid || (typeof plotAktifId !== "undefined" ? plotAktifId : null);
    _lastNodePlotId = id;
    const dlgBox = document.getElementById("player-node-dialogue-ui");
    if (dlgBox) dlgBox.style.display = "none";
    if (!id) { window.daftarDialogGraph = []; window.dialogGraphAktifId = null; return; }
    try {
      const raw = localStorage.getItem(getKeyNodesPlot(id));
      window.daftarDialogGraph = raw ? JSON.parse(raw) : [];
    } catch (e) { window.daftarDialogGraph = []; }
    if (!window.daftarDialogGraph.length) window.daftarDialogGraph.push(buatGraphDefault("Sistem & Dialog #1"));
    window.dialogGraphAktifId = window.daftarDialogGraph[0].id;
    _nodeSelectedId = null;
  };

  function suntikCssNodeStudio() {
    if (document.getElementById("nl-studio-css")) return;
    const st = document.createElement("style");
    st.id = "nl-studio-css";
    st.textContent =
      "#node-logic-studio-modal{position:fixed;inset:14px;background:rgba(9,13,22,0.97);backdrop-filter:blur(10px);border:1.5px solid #38bdf8;border-radius:14px;z-index:99992;display:none;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.92);color:#f8fafc;font-size:11.5px;pointer-events:auto}" +
      ".nl-topbar{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#1e293b;border-bottom:1px solid #334155;gap:6px;flex-wrap:wrap}" +
      ".nl-subbar{display:flex;align-items:center;gap:6px;padding:6px 12px;background:#0f172a;border-bottom:1px solid #1e293b;flex-wrap:wrap}" +
      ".nl-btn{width:auto!important;margin:0!important;padding:4px 9px!important;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer}" +
      ".nl-sel{width:auto!important;margin:0!important;padding:4px 8px!important;border-radius:6px;font-size:11px;background:#1e293b;color:#f8fafc;border:1px solid #334155}" +
      ".nl-body{display:grid;grid-template-columns:1fr 285px;flex:1;overflow:hidden}" +
      "@media(max-width:760px){.nl-body{grid-template-columns:1fr;grid-template-rows:1fr 220px}}" +
      "#nl-viewport{position:relative;overflow:hidden;background:#070b14;background-image:radial-gradient(#1e293b 1.2px,transparent 1.2px);background-size:24px 24px;cursor:grab;touch-action:none}" +
      "#nl-wire-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}" +
      "#nl-world{position:absolute;left:0;top:0;transform-origin:0 0}" +
      ".nl-card{position:absolute;width:205px;background:#1e293b;border:2px solid #38bdf8;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,0.6);user-select:none}" +
      ".nl-card.sel{border-color:#facc15!important;box-shadow:0 0 0 2px rgba(250,204,21,0.35)}" +
      ".nl-chead{display:flex;justify-content:space-between;align-items:center;padding:5px 8px;border-radius:8px 8px 0 0;cursor:grab;font-weight:700;font-size:10.5px}" +
      ".nl-cbody{padding:6px 9px;font-size:10px;color:#94a3b8;display:grid;gap:4px}" +
      ".nl-pin-in{position:absolute;left:-7px;top:26px;width:13px;height:13px;border-radius:50%;background:#f8fafc;border:2.5px solid #38bdf8;cursor:crosshair}" +
      ".nl-pin-out{position:absolute;right:-7px;width:13px;height:13px;border-radius:50%;border:2px solid #0f172a;cursor:crosshair}" +
      "#nl-inspector{background:#0f172a;border-left:1px solid #334155;padding:10px;overflow-y:auto;display:grid;gap:6px;align-content:start}";
    document.head.appendChild(st);
  }

  // =========================================================
  // VISUAL NODE + EVENT SHEET & DIALOGUE STUDIO (KOTAK 3/6)
  // =========================================================
  window.bukaDialogueNodeEditor = function () {
    if (!(typeof modeDev !== "undefined" && modeDev)) return alert("Masuk ke Edit Mode (tekan E) terlebih dahulu!");
    if (typeof plotAktifId === "undefined" || !plotAktifId) return alert("Pilih Plot terlebih dahulu!");
    suntikCssNodeStudio();
    bangunModalNodeStudio();
    const modal = document.getElementById("node-logic-studio-modal");
    const buka = getComputedStyle(modal).display === "none";
    modal.style.display = buka ? "flex" : "none";
    if (buka) { window.muatDialogGraphsPlot(plotAktifId); window.renderDialogueNodeCanvas(); }
  };

  function bangunModalNodeStudio() {
    if (document.getElementById("node-logic-studio-modal")) return;
    const modal = document.createElement("div");
    modal.id = "node-logic-studio-modal";
    modal.addEventListener("pointerdown", e => e.stopPropagation());

    modal.innerHTML =
      "<div class='nl-topbar'>" +
        "<div style='display:flex;align-items:center;gap:5px;flex-wrap:wrap;'>" +
          "<b style='color:#38bdf8;font-size:12.5px;'>NODE & EVENT STUDIO</b>" +
          "<select id='nl-graph-sel' class='nl-sel'></select>" +
          "<button type='button' id='nl-btn-tog' class='nl-btn' style='background:#16a34a;'>ON</button>" +
          "<button type='button' id='nl-btn-new' class='nl-btn' style='background:#0284c7;'>+ Graph</button>" +
          "<button type='button' id='nl-btn-ren' class='nl-btn' style='background:#334155;'>Rename</button>" +
          "<button type='button' id='nl-btn-del' class='nl-btn btn-merah'>Hapus</button>" +
        "</div>" +
        "<div style='display:flex;align-items:center;gap:5px;'>" +
          "<button type='button' onclick='dlgExportJson()' class='nl-btn' style='background:#0f766e;'>Export</button>" +
          "<button type='button' onclick='dlgImportJson()' class='nl-btn' style='background:#334155;'>Import</button>" +
          "<button type='button' id='nl-btn-close' class='nl-btn btn-merah'>X</button>" +
        "</div>" +
      "</div>" +
      "<div class='nl-subbar'>" +
        "<select id='nl-add-ev' class='nl-sel' style='border-color:#10b981;'><option value=''>+ Event (Trigger)</option><option value='on_proximity'>Jarak / Sentuh</option><option value='on_key'>Tekan Tombol</option><option value='on_start'>Mulai Plot</option><option value='on_timer'>Timer Loop</option><option value='on_switch'>Saklar / Tombol 3D</option></select>" +
        "<select id='nl-add-cd' class='nl-sel' style='border-color:#f59e0b;'><option value=''>+ Condition (Cek)</option><option value='check_var'>Cek Uang / Var</option><option value='check_dist'>Cek Jarak</option><option value='check_obj'>Cek Objek 3D</option></select>" +
        "<select id='nl-add-ac' class='nl-sel' style='border-color:#38bdf8;'><option value=''>+ Action (Aksi)</option><option value='act_transform'>Gerak / Putar Objek</option><option value='act_appearance'>Warna / Tampil Objek</option><option value='act_var'>Ubah Uang / Var</option><option value='act_fx_anim'>Animasi / Suara / TP</option><option value='act_spawn'>Spawn Objek Baru</option></select>" +
        "<button type='button' id='nl-add-dlg' class='nl-btn' style='background:#6b21a8;'>+ Dialogue NPC</button>" +
        "<button type='button' id='nl-btn-reset' class='nl-btn' style='background:#334155;margin-left:auto!important;'>Reset View</button>" +
      "</div>" +
      "<div class='nl-body'>" +
        "<div id='nl-viewport'>" +
          "<canvas id='nl-wire-canvas'></canvas>" +
          "<div id='nl-world'><div id='nl-nodes-layer'></div></div>" +
          "<div style='position:absolute;bottom:7px;left:9px;background:rgba(15,23,42,0.85);padding:3px 8px;border-radius:6px;color:#94a3b8;font-size:10px;pointer-events:none;'>Geser kosong = Pan | Scroll = Zoom | Tarik pin kanan ke kiri = Sambung | Klik tengah kabel = Putus</div>" +
        "</div>" +
        "<div id='nl-inspector'></div>" +
      "</div>";

    document.body.appendChild(modal);

    ["nl-add-ev", "nl-add-cd", "nl-add-ac"].forEach(id => {
      document.getElementById(id).onchange = e => {
        if (e.target.value) { tambahNodeBaru(e.target.value); e.target.value = ""; }
      };
    });
    document.getElementById("nl-add-dlg").onclick = () => tambahNodeBaru("npc_dialogue");
    document.getElementById("nl-btn-close").onclick = () => { modal.style.display = "none"; };
    document.getElementById("nl-btn-reset").onclick = () => { _pan = { x: 40, y: 40, zoom: 1, panning: false, sx: 0, sy: 0 }; updateKanvasTransform(); };
    document.getElementById("nl-graph-sel").onchange = e => { window.dialogGraphAktifId = e.target.value; _nodeSelectedId = null; window.renderDialogueNodeCanvas(); };
    document.getElementById("nl-btn-tog").onclick = () => { const g = window.getGraphAktif(); if (g) { g.aktif = g.aktif === false; window.simpanDialogGraphs(); window.renderDialogueNodeCanvas(); } };
    document.getElementById("nl-btn-new").onclick = () => {
      const nm = prompt("Nama Graph baru:", "Graph #" + (window.daftarDialogGraph.length + 1));
      if (!nm || !nm.trim()) return;
      const g = buatGraphDefault(nm.trim());
      window.daftarDialogGraph.push(g); window.dialogGraphAktifId = g.id; _nodeSelectedId = null;
      window.simpanDialogGraphs(); window.renderDialogueNodeCanvas();
    };
    document.getElementById("nl-btn-ren").onclick = () => {
      const g = window.getGraphAktif();
      const nm = g ? prompt("Nama baru Graph:", g.nama) : null;
      if (g && nm && nm.trim()) { g.nama = nm.trim(); window.simpanDialogGraphs(); window.renderDialogueNodeCanvas(); }
    };
    document.getElementById("nl-btn-del").onclick = () => {
      if (window.daftarDialogGraph.length <= 1) return alert("Minimal sisakan 1 Graph!");
      if (!confirm("Hapus Graph aktif ini?")) return;
      window.daftarDialogGraph = window.daftarDialogGraph.filter(x => x.id !== window.dialogGraphAktifId);
      window.dialogGraphAktifId = window.daftarDialogGraph[0].id; _nodeSelectedId = null;
      window.simpanDialogGraphs(); window.renderDialogueNodeCanvas();
    };
    pasangDragPanKanvas();
  }
  // =========================================================
  // VISUAL NODE + EVENT SHEET & DIALOGUE STUDIO (KOTAK 4/6)
  // =========================================================
  function pasangDragPanKanvas() {
    const vp = document.getElementById("nl-viewport");
    vp.addEventListener("pointerdown", e => {
      const pinOut = e.target.closest(".nl-pin-out");
      const head = e.target.closest(".nl-chead");
      const card = e.target.closest(".nl-card");

      if (pinOut) {
        e.stopPropagation();
        const nid = pinOut.dataset.nid, pid = pinOut.dataset.pid, pIdx = Number(pinOut.dataset.pidx) || 0;
        const g = window.getGraphAktif();
        const nd = g && g.nodes.find(n => n.id === nid);
        if (nd) {
          const sx = nd.x + 205, sy = nd.y + 45 + pIdx * 20;
          _wireDraft = { fromNode: nid, fromPort: pid, sx, sy, mx: sx, my: sy };
        }
        return;
      }
      if (head && !e.target.closest("button")) {
        e.stopPropagation();
        const nid = card.dataset.nodeId;
        _nodeSelectedId = nid;
        const g = window.getGraphAktif();
        const nd = g && g.nodes.find(n => n.id === nid);
        if (nd) _nodeDragging = { id: nid, ox: (e.clientX - _pan.x) / _pan.zoom - nd.x, oy: (e.clientY - _pan.y) / _pan.zoom - nd.y };
        renderInspectorNode();
        return;
      }
      if (card) {
        _nodeSelectedId = card.dataset.nodeId;
        window.renderDialogueNodeCanvas();
        return;
      }

      const r = vp.getBoundingClientRect();
      const wx = (e.clientX - r.left - _pan.x) / _pan.zoom;
      const wy = (e.clientY - r.top - _pan.y) / _pan.zoom;
      const g = window.getGraphAktif();
      if (g) {
        const hitIdx = g.wires.findIndex(w => {
          const a = g.nodes.find(n => n.id === w.fromNode);
          const b = g.nodes.find(n => n.id === w.toNode);
          if (!a || !b) return false;
          const pIdx = Math.max(0, (a.outputs || []).findIndex(p => p.id === w.fromPort));
          const mx = (a.x + 205 + b.x) * 0.5;
          const my = (a.y + 45 + pIdx * 20 + b.y + 32) * 0.5;
          return Math.hypot(wx - mx, wy - my) < 18;
        });
        if (hitIdx > -1) { g.wires.splice(hitIdx, 1); window.simpanDialogGraphs(); gambarKabelCanvas2D(); return; }
      }

      _pan.panning = true;
      _pan.sx = e.clientX - _pan.x;
      _pan.sy = e.clientY - _pan.y;
      vp.style.cursor = "grabbing";
    });

    vp.addEventListener("pointerup", e => {
      const pinIn = e.target.closest(".nl-pin-in");
      if (pinIn && _wireDraft) {
        const toNid = pinIn.dataset.nid;
        const g = window.getGraphAktif();
        if (g && toNid && toNid !== _wireDraft.fromNode) {
          g.wires = g.wires.filter(w => !(w.fromNode === _wireDraft.fromNode && w.fromPort === _wireDraft.fromPort));
          g.wires.push({ fromNode: _wireDraft.fromNode, fromPort: _wireDraft.fromPort, toNode: toNid });
          window.simpanDialogGraphs();
        }
      }
      _wireDraft = null;
      gambarKabelCanvas2D();
    });

    vp.addEventListener("wheel", e => {
      e.preventDefault();
      _pan.zoom = Math.max(0.45, Math.min(1.65, Number((_pan.zoom * (e.deltaY < 0 ? 1.1 : 0.9)).toFixed(2))));
      updateKanvasTransform();
    }, { passive: false });

    window.addEventListener("pointermove", e => {
      if (_pan.panning) { _pan.x = e.clientX - _pan.sx; _pan.y = e.clientY - _pan.sy; updateKanvasTransform(); }
      else if (_nodeDragging) {
        const g = window.getGraphAktif();
        const nd = g && g.nodes.find(n => n.id === _nodeDragging.id);
        if (nd) {
          nd.x = Math.round((e.clientX - _pan.x) / _pan.zoom - _nodeDragging.ox);
          nd.y = Math.round((e.clientY - _pan.y) / _pan.zoom - _nodeDragging.oy);
          const card = document.querySelector("[data-node-id='" + nd.id + "']");
          if (card) { card.style.left = nd.x + "px"; card.style.top = nd.y + "px"; }
          gambarKabelCanvas2D();
        }
      } else if (_wireDraft) {
        const r = vp.getBoundingClientRect();
        _wireDraft.mx = (e.clientX - r.left - _pan.x) / _pan.zoom;
        _wireDraft.my = (e.clientY - r.top - _pan.y) / _pan.zoom;
        gambarKabelCanvas2D();
      }
    });

    window.addEventListener("pointerup", () => {
      if (_pan.panning) { _pan.panning = false; vp.style.cursor = "grab"; }
      if (_nodeDragging) { _nodeDragging = null; window.simpanDialogGraphs(); }
      if (_wireDraft) { _wireDraft = null; gambarKabelCanvas2D(); }
    });
  }

  function updateKanvasTransform() {
    const world = document.getElementById("nl-world");
    if (world) world.style.transform = "translate(" + _pan.x + "px, " + _pan.y + "px) scale(" + _pan.zoom + ")";
    gambarKabelCanvas2D();
  }

  function gambarKabelCanvas2D() {
    const cv = document.getElementById("nl-wire-canvas");
    const g = window.getGraphAktif();
    if (!cv || !g) return;
    const rect = cv.getBoundingClientRect();
    if (cv.width !== Math.round(rect.width) || cv.height !== Math.round(rect.height)) {
      cv.width = Math.max(100, Math.round(rect.width));
      cv.height = Math.max(100, Math.round(rect.height));
    }
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.save();
    ctx.translate(_pan.x, _pan.y);
    ctx.scale(_pan.zoom, _pan.zoom);
    ctx.lineWidth = 2.6;

    const drawCurve = (x1, y1, x2, y2, col, drawCutDot) => {
      const dx = Math.max(45, Math.abs(x2 - x1) * 0.5);
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(x1 + dx, y1, x2 - dx, y2, x2, y2);
      ctx.stroke();
      if (drawCutDot) {
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc((x1 + x2) * 0.5, (y1 + y2) * 0.5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    };

    g.wires.forEach(w => {
      const a = g.nodes.find(n => n.id === w.fromNode);
      const b = g.nodes.find(n => n.id === w.toNode);
      if (!a || !b) return;
      const pIdx = Math.max(0, (a.outputs || []).findIndex(p => p.id === w.fromPort));
      drawCurve(a.x + 205, a.y + 45 + pIdx * 20, b.x, b.y + 32, (TEMA_CAT[a.cat] || {}).border || "#38bdf8", true);
    });

    if (_wireDraft) drawCurve(_wireDraft.sx, _wireDraft.sy, _wireDraft.mx, _wireDraft.my, "#facc15", false);
    ctx.restore();
  }
  // =========================================================
  // VISUAL NODE + EVENT SHEET & DIALOGUE STUDIO (KOTAK 5A)
  // =========================================================
  function tambahNodeBaru(typeKey) {
    const g = window.getGraphAktif();
    const spec = KATALOG_NODE[typeKey];
    if (!g || !spec) return;
    const baru = {
      id: "nd_" + Date.now() + "_" + Math.floor(Math.random() * 999),
      cat: spec.cat, type: typeKey,
      x: Math.round((120 - _pan.x) / _pan.zoom + Math.random() * 50),
      y: Math.round((90 - _pan.y) / _pan.zoom + Math.random() * 50),
      data: JSON.parse(JSON.stringify(spec.defData)),
      outputs: JSON.parse(JSON.stringify(spec.defOutputs))
    };
    g.nodes.push(baru);
    _nodeSelectedId = baru.id;
    window.simpanDialogGraphs();
    window.renderDialogueNodeCanvas();
  }

  function ringkasanNode(nd) {
    const d = nd.data || {};
    if (nd.type === "on_proximity") return (d.targetName || "-") + " (" + d.radius + "m)";
    if (nd.type === "on_key") return "Tombol: " + (d.keyCode || "KeyF");
    if (nd.type === "on_start") return "Delay " + (d.delaySec || 0) + "s";
    if (nd.type === "on_timer") return "Tiap " + (d.intervalSec || 2) + "s";
    if (nd.type === "on_switch") return (d.switchName || "-") + " (" + d.mode + ")";
    if (nd.type === "check_var") return (d.scope === "uang" ? "Uang" : d.varName) + " " + d.op + " " + d.value;
    if (nd.type === "check_dist") return (d.targetName || "-") + " " + d.op + " " + d.radius + "m";
    if (nd.type === "check_obj") return (d.targetName || "-") + "." + d.prop;
    if (nd.type === "act_transform") return (d.targetName || "-") + " (" + d.mode + ")";
    if (nd.type === "act_appearance") return (d.targetName || "-") + " (" + d.visible + ")";
    if (nd.type === "act_var") return (d.scope === "uang" ? "Uang" : d.varName) + " " + d.op + " " + d.value;
    if (nd.type === "act_fx_anim") return d.animName || ("FX " + d.soundFreq + "Hz");
    if (nd.type === "act_spawn") return "Spawn " + d.jenis;
    if (nd.type === "npc_dialogue") return (d.speaker || "NPC") + ": " + String(d.text || "").slice(0, 24);
    return nd.type;
  }

  window.renderDialogueNodeCanvas = function () {
    const g = window.getGraphAktif();
    const sel = document.getElementById("nl-graph-sel");
    const layer = document.getElementById("nl-nodes-layer");
    const btnTog = document.getElementById("nl-btn-tog");
    if (!g || !sel || !layer) return;

    sel.innerHTML = window.daftarDialogGraph.map(gr =>
      "<option value='" + gr.id + "'" + (gr.id === g.id ? " selected" : "") + ">" + gr.nama + (gr.aktif === false ? " [OFF]" : "") + "</option>"
    ).join("");
    if (btnTog) {
      const on = g.aktif !== false;
      btnTog.textContent = on ? "Aktif: ON" : "Aktif: OFF";
      btnTog.style.background = on ? "#16a34a" : "#475569";
    }

    layer.innerHTML = g.nodes.map(nd => {
      const tema = TEMA_CAT[nd.cat] || TEMA_CAT.action;
      const spec = KATALOG_NODE[nd.type] || { title: nd.type };
      const pinInHtml = nd.cat !== "event" ? "<div class='nl-pin-in' data-nid='" + nd.id + "' style='border-color:" + tema.border + "'></div>" : "";
      const outList = Array.isArray(nd.outputs) ? nd.outputs : Array.of();
      const outsHtml = outList.map((p, idx) =>
        "<div style='display:flex;justify-content:flex-end;height:16px;color:#38bdf8;font-weight:700'>" + p.label + "</div>" +
        "<div class='nl-pin-out' data-nid='" + nd.id + "' data-pid='" + p.id + "' data-pidx='" + idx + "' style='top:" + (39 + idx * 20) + "px;background:" + tema.border + "'></div>"
      ).join("");

      return "<div class='nl-card" + (nd.id === _nodeSelectedId ? " sel" : "") + "' data-node-id='" + nd.id + "' style='left:" + nd.x + "px;top:" + nd.y + "px;border-color:" + tema.border + "'>" +
        "<div class='nl-chead' style='background:" + tema.head + "'><span>" + spec.title + "</span><button type='button' data-del-nd='" + nd.id + "' class='nl-btn btn-merah' style='padding:0 5px!important'>x</button></div>" +
        "<div class='nl-cbody'><div class='nl-desc'>" + ringkasanNode(nd) + "</div>" + outsHtml + "</div>" +
        pinInHtml + "</div>";
    }).join("");

    layer.querySelectorAll("[data-del-nd]").forEach(b => {
      b.onclick = e => {
        e.stopPropagation();
        const id = b.dataset.delNd;
        g.nodes = g.nodes.filter(x => x.id !== id);
        g.wires = g.wires.filter(w => w.fromNode !== id && w.toNode !== id);
        if (_nodeSelectedId === id) _nodeSelectedId = null;
        window.simpanDialogGraphs();
        window.renderDialogueNodeCanvas();
      };
    });

    updateKanvasTransform();
    renderInspectorNode();
  };
  // =========================================================
  // VISUAL NODE + EVENT SHEET & DIALOGUE STUDIO (KOTAK 5B)
  // =========================================================
  function renderInspectorNode() {
    const box = document.getElementById("nl-inspector");
    const g = window.getGraphAktif();
    if (!box || !g) return;
    const nd = g.nodes.find(n => n.id === _nodeSelectedId);
    if (!nd) { box.innerHTML = "<b style='color:#38bdf8'>INSPECTOR NODE</b><div style='color:#94a3b8'>Klik salah satu node di kanvas untuk mengatur parameter.</div>"; return; }

    const d = nd.data;
    box.innerHTML = "<b style='color:#facc15'>" + (KATALOG_NODE[nd.type] || { title: nd.type }).title + "</b>";

    const inp = (lbl, key, tp = "text") => {
      const el = document.createElement("label");
      el.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1";
      el.innerHTML = "<span>" + lbl + "</span><input type='" + tp + "' step='0.1' value='" + (d[key] !== undefined ? d[key] : "") + "' style='margin:0'>";
      el.querySelector("input").oninput = e => {
        d[key] = tp === "number" ? (parseFloat(e.target.value) || 0) : e.target.value;
        window.simpanDialogGraphs();
        const desc = document.querySelector("[data-node-id='" + nd.id + "'] .nl-desc");
        if (desc) desc.textContent = ringkasanNode(nd);
      };
      box.appendChild(el);
    };

    const sel = (lbl, key, opts) => {
      const el = document.createElement("label");
      el.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1";
      el.innerHTML = "<span>" + lbl + "</span><select style='margin:0'>" + opts.map(o => "<option value='" + o[0] + "'" + (String(d[key]) === String(o[0]) ? " selected" : "") + ">" + o[1] + "</option>").join("") + "</select>";
      el.querySelector("select").onchange = e => { d[key] = e.target.value; window.simpanDialogGraphs(); window.renderDialogueNodeCanvas(); };
      box.appendChild(el);
    };

    if (nd.type === "on_proximity") { inp("Target NPC / Objek:", "targetName"); inp("Radius (m):", "radius", "number"); sel("Mode:", "triggerMode", [["enter", "Sekali Masuk"], ["stay", "Terus Dekat"]]); }
    else if (nd.type === "on_key") { inp("Tombol (KeyF):", "keyCode"); inp("Target Dekat (opsional):", "targetName"); inp("Radius (m):", "radius", "number"); }
    else if (nd.type === "on_start") { inp("Delay (detik):", "delaySec", "number"); }
    else if (nd.type === "on_timer") { inp("Interval (detik):", "intervalSec", "number"); }
    else if (nd.type === "on_switch") { inp("Nama Saklar/Button:", "switchName"); sel("Kondisi:", "mode", [["on", "ON"], ["off", "OFF"]]); }
    else if (nd.type === "check_var") { sel("Sumber:", "scope", [["uang", "Uang"], ["global", "Global Vars"], ["scene", "Scene Vars"]]); if (d.scope !== "uang") inp("Nama Var:", "varName"); sel("Op:", "op", [[">=", ">="], ["<=", "<="], ["==", "=="], ["!=", "!="]]); inp("Nilai:", "value"); }
    else if (nd.type === "check_dist") { inp("Target:", "targetName"); sel("Op:", "op", [["<=", "<="], [">", ">"]]); inp("Jarak (m):", "radius", "number"); }
    else if (nd.type === "check_obj") { inp("Nama Objek:", "targetName"); sel("Prop:", "prop", [["visible", "Visible"], ["anchored", "Anchored"], ["collision", "Collision"]]); sel("Nilai:", "expected", [["true", "True"], ["false", "False"]]); }
    else if (nd.type === "act_transform") { inp("Nama Objek:", "targetName"); sel("Mode:", "mode", [["add_pos", "+Posisi"], ["set_pos", "Set Posisi"], ["add_rot", "+Rotasi"], ["set_scale", "Set Skala"]]); inp("X:", "x", "number"); inp("Y:", "y", "number"); inp("Z:", "z", "number"); }
    else if (nd.type === "act_appearance") { inp("Nama Objek:", "targetName"); sel("Tampil:", "visible", [["keep", "Tetap"], ["show", "Show"], ["hide", "Hide"], ["toggle", "Toggle"]]); inp("Warna:", "color", "color"); sel("Collision:", "collision", [["keep", "Tetap"], ["true", "ON"], ["false", "OFF"]]); }
    else if (nd.type === "act_var") { sel("Target:", "scope", [["uang", "Uang"], ["global", "Global Vars"], ["scene", "Scene Vars"]]); if (d.scope !== "uang") inp("Nama Var:", "varName"); sel("Aksi:", "op", [["add", "Tambah (+)"], ["sub", "Kurangi (-)"], ["set", "Set (=)"]]); inp("Nilai:", "value"); }
    else if (nd.type === "act_fx_anim") { inp("Animasi:", "animName"); inp("Suara Hz:", "soundFreq", "number"); inp("Ledakkan Objek:", "explodeTarget"); inp("TP X:", "tpX"); inp("TP Y:", "tpY"); inp("TP Z:", "tpZ"); }
    else if (nd.type === "act_spawn") { inp("Jenis Blok:", "jenis"); inp("X:", "x", "number"); inp("Y:", "y", "number"); inp("Z:", "z", "number"); inp("Warna:", "color", "color"); }
    else if (nd.type === "npc_dialogue") {
      inp("Pembicara:", "speaker");
      const ta = document.createElement("textarea"); ta.rows = 2; ta.value = d.text || ""; ta.oninput = () => { d.text = ta.value; window.simpanDialogGraphs(); }; box.appendChild(ta);
      inp("Animasi Bicara:", "animName");
      const bAdd = document.createElement("button"); bAdd.type = "button"; bAdd.className = "nl-btn"; bAdd.textContent = "+ Tambah Opsi"; bAdd.style.background = "#7e22ce";
      bAdd.onclick = () => {
        if (d.choices.length < 4) {
          d.choices.push({ label: "Opsi " + (d.choices.length + 1), rewardMoney: 0, varName: "", accId: "" });
          nd.outputs = d.choices.map((x, i) => ({ id: "out_" + i, label: "Opsi " + (i + 1) }));
          window.simpanDialogGraphs(); window.renderDialogueNodeCanvas();
        }
      };
      box.appendChild(bAdd);
      d.choices.forEach((ch, idx) => {
        const c = document.createElement("div"); c.style.cssText = "background:#1e293b;padding:5px;border-radius:6px;display:grid;gap:3px";
        c.innerHTML =
          "<b>Opsi " + (idx + 1) + "</b>" +
          "<input data-ol='" + idx + "' value='" + ch.label + "' placeholder='Teks Tombol' style='margin:0;padding:3px'>" +
          "<input type='number' data-om='" + idx + "' value='" + (ch.rewardMoney || 0) + "' placeholder='Hadiah $' style='margin:0;padding:3px'>" +
          "<input data-ov='" + idx + "' value='" + (ch.varName || "") + "' placeholder='Var=Nilai' style='margin:0;padding:3px'>" +
          "<input data-oa='" + idx + "' value='" + (ch.accId || "") + "' placeholder='ID Aksesori' style='margin:0;padding:3px'>";
        box.appendChild(c);
      });
      box.querySelectorAll("[data-ol]").forEach(e => { e.oninput = () => { d.choices[Number(e.dataset.ol)].label = e.value; window.simpanDialogGraphs(); }; });
      box.querySelectorAll("[data-om]").forEach(e => { e.oninput = () => { d.choices[Number(e.dataset.om)].rewardMoney = Number(e.value) || 0; window.simpanDialogGraphs(); }; });
      box.querySelectorAll("[data-ov]").forEach(e => { e.oninput = () => { d.choices[Number(e.dataset.ov)].varName = e.value.trim(); window.simpanDialogGraphs(); }; });
      box.querySelectorAll("[data-oa]").forEach(e => { e.oninput = () => { d.choices[Number(e.dataset.oa)].accId = e.value.trim(); window.simpanDialogGraphs(); }; });
    }
  }
  // =========================================================
  // VISUAL NODE + EVENT SHEET & DIALOGUE STUDIO (KOTAK 6A)
  // =========================================================
  function cariTarget(nama) {
    if (!nama) return null;
    const clean = String(nama).trim();
    if (typeof daftarNpcPlot !== "undefined") {
      const npc = daftarNpcPlot.find(n => n.nama === clean || n.id === clean);
      if (npc && npc.mesh) return npc.mesh;
    }
    return typeof cariObjekBerdasarkanNama === "function" ? cariObjekBerdasarkanNama(clean) : null;
  }

  function parseVal(raw) {
    const s = String(raw).trim();
    if (s === "true") return true;
    if (s === "false") return false;
    const n = Number(s);
    return !isNaN(n) && s !== "" ? n : s;
  }

  function jalankanRantai(graph, nodeId, portId = "out_0", depth = 0) {
    if (!graph || depth > 25) return;
    const wire = graph.wires.find(w => w.fromNode === nodeId && w.fromPort === portId);
    if (!wire) return;
    const nd = graph.nodes.find(n => n.id === wire.toNode);
    if (!nd) return;
    const d = nd.data || {};

    if (nd.cat === "condition") {
      let ok = false;
      if (nd.type === "check_var") {
        const akt = d.scope === "uang" ? (typeof totalUang !== "undefined" ? totalUang : 0) : (d.scope === "global" ? (globalVars[d.varName] || 0) : (sceneVars[d.varName] || 0));
        const tgt = parseVal(d.value);
        ok = d.op === ">=" ? Number(akt) >= Number(tgt) : (d.op === "<=" ? Number(akt) <= Number(tgt) : (d.op === "==" ? akt == tgt : akt != tgt));
      } else if (nd.type === "check_dist") {
        const t = cariTarget(d.targetName);
        if (t && typeof player !== "undefined") { const dist = player.position.distanceTo(t.position); ok = d.op === "<=" ? dist <= Number(d.radius) : dist > Number(d.radius); }
      } else if (nd.type === "check_obj") {
        const t = cariTarget(d.targetName);
        if (t) { const exp = parseVal(d.expected); ok = d.prop === "visible" ? t.visible === exp : (d.prop === "anchored" ? !!t.userData.anchored === exp : !!t.userData.collision === exp); }
      }
      jalankanRantai(graph, nd.id, ok ? "out_0" : "out_1", depth + 1);
    } else if (nd.cat === "action") {
      if (nd.type === "act_transform") {
        const o = cariTarget(d.targetName);
        if (o) {
          if (d.mode === "add_pos") { o.position.x += Number(d.x) || 0; o.position.y += Number(d.y) || 0; o.position.z += Number(d.z) || 0; }
          else if (d.mode === "set_pos") o.position.set(Number(d.x) || 0, Number(d.y) || 0, Number(d.z) || 0);
          else if (d.mode === "add_rot") { const deg = Math.PI / 180; o.rotation.x += (Number(d.x) || 0) * deg; o.rotation.y += (Number(d.y) || 0) * deg; o.rotation.z += (Number(d.z) || 0) * deg; }
          else if (d.mode === "set_scale") o.scale.set(Math.max(0.1, Number(d.x) || 1), Math.max(0.1, Number(d.y) || 1), Math.max(0.1, Number(d.z) || 1));
        }
      } else if (nd.type === "act_appearance") {
        const o = cariTarget(d.targetName);
        if (o) {
          if (d.visible === "show") o.visible = true; else if (d.visible === "hide") o.visible = false; else if (d.visible === "toggle") o.visible = !o.visible;
          if (d.color && o.material) o.material.color.set(d.color);
          if (d.collision === "true") o.userData.collision = true; else if (d.collision === "false") o.userData.collision = false;
        }
      } else if (nd.type === "act_var") {
        const val = parseVal(d.value);
        if (d.scope === "uang" && typeof totalUang !== "undefined") {
          totalUang = d.op === "add" ? totalUang + (Number(val) || 0) : (d.op === "sub" ? Math.max(0, totalUang - (Number(val) || 0)) : (Number(val) || 0));
          if (typeof simpanUangKeBrowser === "function") simpanUangKeBrowser();
        } else if (d.varName) {
          const st = d.scope === "global" ? globalVars : sceneVars;
          st[d.varName] = d.op === "add" ? (Number(st[d.varName]) || 0) + (Number(val) || 0) : (d.op === "sub" ? (Number(st[d.varName]) || 0) - (Number(val) || 0) : val);
          if (d.scope === "global" && typeof simpanGlobalVars === "function") simpanGlobalVars();
          if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true);
        }
      } else if (nd.type === "act_fx_anim") {
        if (d.animName && typeof window.playAnim === "function") window.playAnim(d.animName.trim(), true);
        if (Number(d.soundFreq) > 0 && typeof bunyiSynth === "function") bunyiSynth(Number(d.soundFreq), 0.18, "sine", 0.08);
        if (d.explodeTarget && typeof buatLedakan === "function") { const t = cariTarget(d.explodeTarget); if (t) buatLedakan(t.position, 9); }
        if (d.tpX !== "" && d.tpZ !== "" && typeof player !== "undefined") player.position.set(Number(d.tpX) || 0, Number(d.tpY) || 2, Number(d.tpZ) || 0);
      } else if (nd.type === "act_spawn" && typeof taruhObjek === "function") {
        taruhObjek(d.jenis || "part_block", Number(d.x) || 0, Number(d.z) || 0, { y: Number(d.y) || 2, warna: d.color || "#38bdf8", anchored: d.anchored !== false });
      }
      jalankanRantai(graph, nd.id, "out_0", depth + 1);
    } else if (nd.cat === "dialogue") {
      let ui = document.getElementById("player-node-dialogue-ui");
      if (!ui) {
        ui = document.createElement("div"); ui.id = "player-node-dialogue-ui"; ui.className = "draggable-panel";
        ui.style.cssText = "position:fixed;bottom:14%;left:50%;transform:translateX(-50%);width:540px;max-width:92vw;background:rgba(15,23,42,0.95);border:2px solid #c084fc;border-radius:14px;padding:14px 18px;color:#f8fafc;z-index:99995;display:none;flex-direction:column;gap:10px";
        document.body.appendChild(ui);
      }
      if (d.animName && typeof window.playAnim === "function") window.playAnim(d.animName.trim(), true);
      ui.style.display = "flex";
      ui.innerHTML =
        "<div style='display:flex;justify-content:space-between;'><b style='color:#c084fc;'>" + (d.speaker || "NPC") + "</b>" +
        "<button type='button' onclick='this.parentElement.parentElement.style.display=\"none\"' style='width:auto;margin:0;padding:2px 8px;background:#334155;'>Tutup</button></div>" +
        "<div style='font-size:12.5px;'>" + (d.text || "...") + "</div><div id='nl-dlg-btns' style='display:flex;gap:6px;flex-wrap:wrap;'></div>";
      const bw = document.getElementById("nl-dlg-btns");
      const listChoices = Array.isArray(d.choices) ? d.choices : Array.of();
      listChoices.forEach((ch, idx) => {
        const b = document.createElement("button"); b.type = "button"; b.textContent = ch.label || ("Opsi " + (idx + 1));
        b.style.cssText = "width:auto;margin:0;padding:6px 12px;background:linear-gradient(135deg,#6b21a8,#0284c7);color:#fff;border-radius:8px;font-weight:700";
        b.onclick = () => {
          if (ch.rewardMoney && typeof totalUang !== "undefined") { totalUang += Number(ch.rewardMoney) || 0; if (typeof simpanUangKeBrowser === "function") simpanUangKeBrowser(); }
          if (ch.varName && ch.varName.includes("=") && typeof sceneVars !== "undefined") { const [vk, vv] = ch.varName.split("="); sceneVars[vk.trim()] = parseVal(vv); if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true); }
          if (ch.accId && typeof window.unlockAvatarAccessory === "function") window.unlockAvatarAccessory(ch.accId.trim(), ch.accId.trim());
          ui.style.display = "none"; jalankanRantai(graph, nd.id, "out_" + idx, 1);
        };
        bw.appendChild(b);
      });
    }
  }
  // =========================================================
  // VISUAL NODE + EVENT SHEET & DIALOGUE STUDIO (KOTAK 6B)
  // =========================================================
  const _mem = { pid: null, elapsed: 0, starts: new Set(), prox: new Set(), timers: new Map(), sw: new Map() };

  window.addEventListener("keydown", e => {
    if ((typeof modeDev !== "undefined" && modeDev) || !plotAktifId) return;
    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    window.daftarDialogGraph.forEach(g => {
      if (g.aktif === false) return;
      g.nodes.filter(n => n.type === "on_key").forEach(nd => {
        const d = nd.data || {};
        if ((d.keyCode || "KeyF").toLowerCase() !== e.code.toLowerCase()) return;
        if (d.targetName) { const t = cariTarget(d.targetName); if (!t || typeof player === "undefined" || player.position.distanceTo(t.position) > (Number(d.radius) || 5)) return; }
        jalankanRantai(g, nd.id, "out_0", 0);
      });
    });
  });

  setInterval(() => {
    const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
    if (pid !== _lastNodePlotId) {
      window.muatDialogGraphsPlot(pid);
      _mem.pid = null; _mem.elapsed = 0; _mem.starts.clear(); _mem.prox.clear(); _mem.timers.clear(); _mem.sw.clear();
    }
    if ((typeof modeDev !== "undefined" && modeDev) || !pid || !window.daftarDialogGraph.length) return;
    if (_mem.pid !== pid) { _mem.pid = pid; _mem.elapsed = 0; _mem.starts.clear(); }
    _mem.elapsed += 0.1;

    window.daftarDialogGraph.forEach(g => {
      if (g.aktif === false) return;
      g.nodes.forEach(nd => {
        const d = nd.data || {};
        if (nd.type === "on_start") {
          const k = g.id + ":" + nd.id;
          if (!_mem.starts.has(k) && _mem.elapsed >= (Number(d.delaySec) || 0)) { _mem.starts.add(k); jalankanRantai(g, nd.id, "out_0", 0); }
        } else if (nd.type === "on_timer") {
          const k = g.id + ":" + nd.id;
          const acc = (_mem.timers.get(k) || 0) + 0.1;
          if (acc >= Math.max(0.2, Number(d.intervalSec) || 2)) { _mem.timers.set(k, 0); jalankanRantai(g, nd.id, "out_0", 0); }
          else _mem.timers.set(k, acc);
        } else if (nd.type === "on_proximity" && typeof player !== "undefined") {
          const t = cariTarget(d.targetName);
          if (!t) return;
          const dalam = player.position.distanceTo(t.position) <= (Number(d.radius) || 4.5);
          const k = g.id + ":" + nd.id;
          if (d.triggerMode === "stay") { if (dalam) jalankanRantai(g, nd.id, "out_0", 0); }
          else if (dalam && !_mem.prox.has(k)) { _mem.prox.add(k); jalankanRantai(g, nd.id, "out_0", 0); }
          else if (!dalam && _mem.prox.has(k)) _mem.prox.delete(k);
        } else if (nd.type === "on_switch") {
          const sw = String(d.switchName || "").trim();
          if (!sw) return;
          const akt = !!((typeof statusSaklarNama !== "undefined" && statusSaklarNama[sw]) || (typeof statusTombolNama !== "undefined" && statusTombolNama[sw]));
          const k = g.id + ":" + nd.id;
          const prev = !!_mem.sw.get(k);
          if (akt !== prev) {
            _mem.sw.set(k, akt);
            if ((d.mode === "on" && akt) || (d.mode === "off" && !akt)) jalankanRantai(g, nd.id, "out_0", 0);
          }
        }
      });
    });
  }, 100);

  setTimeout(() => {
    const bHud = document.getElementById("btn-quick-edit-hud");
    const bDlg = document.getElementById("btn-standalone-dialogue-editor");
    if (bHud) { bHud.style.top = "10px"; bHud.style.right = "245px"; }
    if (bDlg) { bDlg.style.top = "10px"; bDlg.style.right = "345px"; bDlg.textContent = "Node & Dialog"; }
  }, 500);
})();
