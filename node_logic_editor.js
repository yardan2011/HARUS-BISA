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
// EKSPANSI NODE GDEVELOP-STYLE + DIALOGUE PRO (KOTAK 1/4)
// =========================================================
(function initNodeExpansionSuite() {
  const EXTRA_SPECS = {
    // Events
    on_ui_click: { cat: "event", title: "Ev: Klik Tombol UI", defData: { uiName: "BUTTON_1" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    on_obj_click: { cat: "event", title: "Ev: Klik Objek 3D", defData: { targetName: "Pintu1", maxDist: 10 }, defOutputs: [{ id: "out_0", label: "Next" }] },
    on_hp_low: { cat: "event", title: "Ev: HP Pemain <= X", defData: { threshold: 0 }, defOutputs: [{ id: "out_0", label: "Next" }] },
    on_vehicle: { cat: "event", title: "Ev: Naik/Turun Kendaraan", defData: { state: "enter" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    // Conditions
    check_random: { cat: "condition", title: "Cek: Peluang Acak (%)", defData: { chance: 50 }, defOutputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] },
    check_hp: { cat: "condition", title: "Cek: HP Pemain", defData: { op: ">=", value: 50 }, defOutputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] },
    check_item: { cat: "condition", title: "Cek: Punya Tool/Aksesori", defData: { itemType: "tool", itemName: "Pedang" }, defOutputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] },
    gate_and: { cat: "condition", title: "Logika: AND (2 Syarat)", defData: { timeoutSec: 1.5 }, defOutputs: [{ id: "out_0", label: "Both True" }] },
    // Actions & Flow
    act_wait: { cat: "action", title: "Flow: Wait / Tunggu (s)", defData: { sec: 2.0 }, defOutputs: [{ id: "out_0", label: "After" }] },
    act_once: { cat: "action", title: "Flow: Trigger Once", defData: { lockId: "once_1" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_tween: { cat: "action", title: "Act: Smooth Tween Objek", defData: { targetName: "Pintu1", mode: "add_pos", x: 0, y: 4, z: 0, durSec: 1.2 }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_hp: { cat: "action", title: "Act: Ubah HP / Stamina", defData: { target: "hp", op: "add", value: 25 }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_env: { cat: "action", title: "Act: Cuaca & Waktu", defData: { weather: "keep", timeOfDay: "keep" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_ui_vis: { cat: "action", title: "Act: Tampil/Sembunyi UI", defData: { uiName: "HUD_1", action: "toggle" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_give_item: { cat: "action", title: "Act: Beri Tool/Aksesori", defData: { itemType: "tool", itemName: "Pedang Sakti", bentuk: "pedang", warna: "#38bdf8" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_save_prog: { cat: "action", title: "Act: Save/Load Progress", defData: { mode: "save", slot: "slot1" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_banner: { cat: "action", title: "Act: Banner Notifikasi", defData: { text: "Misi Baru Dimulai!", sec: 3.5, color: "#38bdf8" }, defOutputs: [{ id: "out_0", label: "Next" }] }
  };

  function suntikOpsiDropdownStudio() {
    const mapDrop = {
      "nl-add-ev": [
        ["on_ui_click", "Klik Tombol UI"],
        ["on_obj_click", "Klik Objek 3D"],
        ["on_hp_low", "HP Pemain <= X"],
        ["on_vehicle", "Naik/Turun Kendaraan"]
      ],
      "nl-add-cd": [
        ["check_random", "Peluang Acak (%)"],
        ["check_hp", "Cek HP Pemain"],
        ["check_item", "Punya Tool/Aksesori"],
        ["gate_and", "Gerbang AND (2 Input)"]
      ],
      "nl-add-ac": [
        ["act_wait", "Wait / Tunggu (Detik)"],
        ["act_once", "Trigger Once (1x)"],
        ["act_tween", "Smooth Tween Objek"],
        ["act_hp", "Ubah HP / Stamina"],
        ["act_env", "Ubah Cuaca & Waktu"],
        ["act_ui_vis", "Tampil/Sembunyi UI"],
        ["act_give_item", "Beri Tool / Aksesori"],
        ["act_save_prog", "Save / Load Progress"],
        ["act_banner", "Banner Notifikasi"]
      ]
    };

    Object.keys(mapDrop).forEach(selId => {
      const sel = document.getElementById(selId);
      if (!sel) return;
      mapDrop[selId].forEach(pair => {
        if (!sel.querySelector("option[value='" + pair[0] + "']")) {
          const opt = document.createElement("option");
          opt.value = pair[0];
          opt.textContent = pair[1];
          sel.appendChild(opt);
        }
      });
    });
  }

  const _asliBukaExp = window.bukaDialogueNodeEditor;
  window.bukaDialogueNodeEditor = function () {
    _asliBukaExp();
    suntikOpsiDropdownStudio();
  };

  function ringkasanExtra(nd) {
    const d = nd.data || {};
    if (nd.type === "on_ui_click") return "UI: " + (d.uiName || "-");
    if (nd.type === "on_obj_click") return "Klik: " + (d.targetName || "-");
    if (nd.type === "on_hp_low") return "HP <= " + (d.threshold ?? 0);
    if (nd.type === "on_vehicle") return d.state === "exit" ? "Saat Turun" : "Saat Naik";
    if (nd.type === "check_random") return "Peluang " + (d.chance || 50) + "%";
    if (nd.type === "check_hp") return "HP " + d.op + " " + d.value;
    if (nd.type === "check_item") return d.itemType + ": " + d.itemName;
    if (nd.type === "gate_and") return "Tunggu 2 Input (" + d.timeoutSec + "s)";
    if (nd.type === "act_wait") return "Tunggu " + (d.sec || 1) + " detik";
    if (nd.type === "act_once") return "Sekali (" + (d.lockId || "once") + ")";
    if (nd.type === "act_tween") return "Tween " + d.targetName + " (" + d.durSec + "s)";
    if (nd.type === "act_hp") return d.target.toUpperCase() + " " + d.op + " " + d.value;
    if (nd.type === "act_env") return "Cuaca:" + d.weather + " | Jam:" + d.timeOfDay;
    if (nd.type === "act_ui_vis") return d.uiName + " (" + d.action + ")";
    if (nd.type === "act_give_item") return "Beri " + d.itemName;
    if (nd.type === "act_save_prog") return d.mode.toUpperCase() + " [" + d.slot + "]";
    if (nd.type === "act_banner") return "\"" + String(d.text || "").slice(0, 22) + "\"";
    return "";
  }
  // =========================================================
  // EKSPANSI NODE GDEVELOP-STYLE + DIALOGUE PRO (KOTAK 2/4)
  // =========================================================
  const _asliRenderExp = window.renderDialogueNodeCanvas;
  window.renderDialogueNodeCanvas = function () {
    suntikOpsiDropdownStudio();
    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    if (g && Array.isArray(g.nodes)) {
      g.nodes.forEach(nd => {
        const sp = EXTRA_SPECS[nd.type];
        if (sp && (!nd.data || Object.keys(nd.data).length === 0)) {
          nd.cat = sp.cat;
          nd.data = JSON.parse(JSON.stringify(sp.defData));
          nd.outputs = JSON.parse(JSON.stringify(sp.defOutputs));
        }
      });
    }

    _asliRenderExp();
    if (!g) return;

    g.nodes.forEach(nd => {
      const sp = EXTRA_SPECS[nd.type];
      if (!sp) return;
      const card = document.querySelector("[data-node-id='" + nd.id + "']");
      if (!card) return;
      const tEl = card.querySelector(".nl-chead span");
      const dEl = card.querySelector(".nl-desc");
      if (tEl) tEl.textContent = sp.title;
      if (dEl) dEl.textContent = ringkasanExtra(nd);
    });

    const box = document.getElementById("nl-inspector");
    const selCard = document.querySelector(".nl-card.sel");
    const ndAktif = selCard ? g.nodes.find(n => n.id === selCard.dataset.nodeId) : null;
    if (!box || !ndAktif) return;

    const d = ndAktif.data;
    const addI = (lbl, k, tp = "text") => {
      const el = document.createElement("label");
      el.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
      el.innerHTML = "<span>" + lbl + "</span><input type='" + tp + "' step='0.1' value='" + (d[k] !== undefined ? d[k] : "") + "' style='margin:0;'>";
      el.querySelector("input").oninput = e => {
        d[k] = tp === "number" ? (parseFloat(e.target.value) || 0) : e.target.value;
        window.simpanDialogGraphs();
        const desc = document.querySelector("[data-node-id='" + ndAktif.id + "'] .nl-desc");
        if (desc && EXTRA_SPECS[ndAktif.type]) desc.textContent = ringkasanExtra(ndAktif);
      };
      box.appendChild(el);
    };
    const addS = (lbl, k, opts) => {
      const el = document.createElement("label");
      el.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
      el.innerHTML = "<span>" + lbl + "</span><select style='margin:0;'>" + opts.map(o => "<option value='" + o[0] + "'" + (String(d[k]) === String(o[0]) ? " selected" : "") + ">" + o[1] + "</option>").join("") + "</select>";
      el.querySelector("select").onchange = e => { d[k] = e.target.value; window.simpanDialogGraphs(); window.renderDialogueNodeCanvas(); };
      box.appendChild(el);
    };

    if (EXTRA_SPECS[ndAktif.type]) {
      box.innerHTML = "<b style='color:#facc15;'>" + EXTRA_SPECS[ndAktif.type].title + "</b>";
      if (ndAktif.type === "on_ui_click") addI("Nama ID Tombol UI:", "uiName");
      else if (ndAktif.type === "on_obj_click") { addI("Nama Objek 3D:", "targetName"); addI("Jarak Maks Klik (m):", "maxDist", "number"); }
      else if (ndAktif.type === "on_hp_low") addI("Batas HP (0 = Mati):", "threshold", "number");
      else if (ndAktif.type === "on_vehicle") addS("Kondisi Kendaraan:", "state", [["enter", "Saat Naik Kursi"], ["exit", "Saat Turun"]]);
      else if (ndAktif.type === "check_random") addI("Persentase True (1-100%):", "chance", "number");
      else if (ndAktif.type === "check_hp") { addS("Operator:", "op", [[">=", ">="], ["<=", "<="], ["==", "=="]]); addI("Nilai HP:", "value", "number"); }
      else if (ndAktif.type === "check_item") { addS("Jenis Item:", "itemType", [["tool", "Tool di Tas"], ["acc", "Aksesori Avatar"]]); addI("Nama Tool / ID Aksesori:", "itemName"); }
      else if (ndAktif.type === "gate_and") addI("Jeda Sinkron 2 Kabel (detik):", "timeoutSec", "number");
      else if (ndAktif.type === "act_wait") addI("Tunggu Selama (detik):", "sec", "number");
      else if (ndAktif.type === "act_once") addI("ID Kunci Unik:", "lockId");
      else if (ndAktif.type === "act_tween") { addI("Nama Objek 3D:", "targetName"); addS("Mode Tween:", "mode", [["add_pos", "Geser Halus (+XYZ)"], ["set_pos", "Ke Koordinat (XYZ)"], ["add_rot", "Putar Halus (+Deg)"], ["set_scale", "Ubah Skala"]]); addI("Target X:", "x", "number"); addI("Target Y:", "y", "number"); addI("Target Z:", "z", "number"); addI("Durasi (detik):", "durSec", "number"); }
      else if (ndAktif.type === "act_hp") { addS("Target:", "target", [["hp", "HP Pemain"], ["stamina", "Stamina"]]); addS("Operasi:", "op", [["add", "Tambah (+)"], ["sub", "Kurangi (-)"], ["set", "Set (=)"]]); addI("Nilai:", "value", "number"); }
      else if (ndAktif.type === "act_env") { addS("Cuaca:", "weather", [["keep", "Tetap"], ["rain", "Hujan"], ["clear", "Cerah"]]); addS("Waktu:", "timeOfDay", [["keep", "Tetap"], ["siang", "Siang"], ["sore", "Sore"], ["malam", "Malam"], ["neon", "Neon Night"]]); }
      else if (ndAktif.type === "act_ui_vis") { addI("Nama ID Elemen UI:", "uiName"); addS("Aksi:", "action", [["show", "Tampilkan"], ["hide", "Sembunyikan"], ["toggle", "Toggle"]]); }
      else if (ndAktif.type === "act_give_item") { addS("Jenis Hadiah:", "itemType", [["tool", "Buat Tool ke Tas"], ["acc", "Unlock Aksesori Avatar"]]); addI("Nama Tool / ID Aksesori:", "itemName"); addS("Bentuk Tool:", "bentuk", [["pedang", "Pedang"], ["tongkat", "Tongkat"], ["palu", "Palu"], ["pistol", "Blaster"], ["senter", "Senter"]]); addI("Warna Tool:", "warna", "color"); }
      else if (ndAktif.type === "act_save_prog") { addS("Mode:", "mode", [["save", "Save Progress"], ["load", "Load Progress"]]); addI("Nama Slot:", "slot"); }
      else if (ndAktif.type === "act_banner") { addI("Teks Banner:", "text"); addI("Durasi Tampil (detik):", "sec", "number"); addI("Warna Bingkai:", "color", "color"); }
    } else if (ndAktif.type === "npc_dialogue") {
      // Tambahan Mode Tanpa NPC, Auto-Close & Syarat Harga Opsi pada Dialogue Tree
      addS("Gaya Kotak Dialog:", "dlgStyle", [["npc", "Dialog NPC (Normal)"], ["narrator", "Tanpa NPC (Narator / Sistem)"], ["radio", "Radio / Walkie-Talkie"]]);
      addI("Auto-Close Detik (0 = manual):", "autoCloseSec", "number");
      (d.choices || []).forEach((ch, idx) => {
        addI("Syarat Uang Opsi " + (idx + 1) + " ($):", "reqMoney_" + idx, "number");
      });
    }
  };
  // =========================================================
  // EKSPANSI NODE GDEVELOP-STYLE + DIALOGUE PRO (KOTAK 3A)
  // =========================================================
  const _expOnceLocks = new Set();
  const _expAndHits = new Map();
  const _expTweens = Array.of();

  function cariObjByNameExp(nama) {
    if (!nama) return null;
    const clean = String(nama).trim();
    if (typeof daftarNpcPlot !== "undefined") {
      const npc = daftarNpcPlot.find(n => n.nama === clean || n.id === clean);
      if (npc && npc.mesh) return npc.mesh;
    }
    return typeof cariObjekBerdasarkanNama === "function" ? cariObjekBerdasarkanNama(clean) : null;
  }

  function tampilkanBannerNotif(teks, durasiSec, warna) {
    let bn = document.getElementById("nl-top-banner");
    if (!bn) {
      bn = document.createElement("div");
      bn.id = "nl-top-banner";
      bn.style.cssText =
        "position:fixed;top:16px;left:50%;transform:translateX(-50%);padding:9px 18px;" +
        "background:rgba(15,23,42,0.94);border:2px solid #38bdf8;border-radius:10px;" +
        "color:#f8fafc;font-weight:700;font-size:13px;z-index:99996;pointer-events:none;" +
        "box-shadow:0 10px 28px rgba(0,0,0,0.8);display:none;text-align:center;";
      document.body.appendChild(bn);
    }
    bn.style.borderColor = warna || "#38bdf8";
    bn.textContent = teks || "";
    bn.style.display = "block";
    clearTimeout(bn._tm);
    bn._tm = setTimeout(() => { bn.style.display = "none"; }, Math.max(0.5, Number(durasiSec) || 3) * 1000);
  }

  window.jalankanRantaiEkspansi = function (graph, fromNodeId, portId = "out_0", depth = 0) {
    if (!graph || depth > 30) return;
    const wire = graph.wires.find(w => w.fromNode === fromNodeId && w.fromPort === portId);
    if (!wire) return;
    const nd = graph.nodes.find(n => n.id === wire.toNode);
    if (!nd) return;
    const d = nd.data || {};

    if (!EXTRA_SPECS[nd.type] && nd.type !== "npc_dialogue") {
      if (nd.cat === "condition") {
        let ok = false;
        if (nd.type === "check_var") {
          const akt = d.scope === "uang" ? (typeof totalUang !== "undefined" ? totalUang : 0) : (d.scope === "global" ? (globalVars[d.varName] || 0) : (sceneVars[d.varName] || 0));
          const tgt = d.value === "true" ? true : (d.value === "false" ? false : (!isNaN(Number(d.value)) && d.value !== "" ? Number(d.value) : d.value));
          ok = d.op === ">=" ? Number(akt) >= Number(tgt) : (d.op === "<=" ? Number(akt) <= Number(tgt) : (d.op === "==" ? akt == tgt : akt != tgt));
        } else if (nd.type === "check_dist") {
          const t = cariObjByNameExp(d.targetName);
          if (t && typeof player !== "undefined") ok = d.op === "<=" ? player.position.distanceTo(t.position) <= Number(d.radius) : player.position.distanceTo(t.position) > Number(d.radius);
        } else if (nd.type === "check_obj") {
          const t = cariObjByNameExp(d.targetName);
          if (t) { const exp = d.expected === "true"; ok = d.prop === "visible" ? t.visible === exp : (d.prop === "anchored" ? !!t.userData.anchored === exp : !!t.userData.collision === exp); }
        }
        window.jalankanRantaiEkspansi(graph, nd.id, ok ? "out_0" : "out_1", depth + 1);
      } else if (nd.cat === "action") {
        if (nd.type === "act_transform") {
          const o = cariObjByNameExp(d.targetName);
          if (o) {
            if (d.mode === "add_pos") { o.position.x += Number(d.x) || 0; o.position.y += Number(d.y) || 0; o.position.z += Number(d.z) || 0; }
            else if (d.mode === "set_pos") o.position.set(Number(d.x) || 0, Number(d.y) || 0, Number(d.z) || 0);
            else if (d.mode === "add_rot") { const deg = Math.PI / 180; o.rotation.x += (Number(d.x) || 0) * deg; o.rotation.y += (Number(d.y) || 0) * deg; o.rotation.z += (Number(d.z) || 0) * deg; }
            else if (d.mode === "set_scale") o.scale.set(Math.max(0.1, Number(d.x) || 1), Math.max(0.1, Number(d.y) || 1), Math.max(0.1, Number(d.z) || 1));
          }
        } else if (nd.type === "act_appearance") {
          const o = cariObjByNameExp(d.targetName);
          if (o) {
            if (d.visible === "show") o.visible = true; else if (d.visible === "hide") o.visible = false; else if (d.visible === "toggle") o.visible = !o.visible;
            if (d.color && o.material) o.material.color.set(d.color);
            if (d.collision === "true") o.userData.collision = true; else if (d.collision === "false") o.userData.collision = false;
          }
        } else if (nd.type === "act_var") {
          const val = d.value === "true" ? true : (d.value === "false" ? false : (!isNaN(Number(d.value)) && d.value !== "" ? Number(d.value) : d.value));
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
          if (d.explodeTarget && typeof buatLedakan === "function") { const t = cariObjByNameExp(d.explodeTarget); if (t) buatLedakan(t.position, 9); }
          if (d.tpX !== "" && d.tpZ !== "" && typeof player !== "undefined") player.position.set(Number(d.tpX) || 0, Number(d.tpY) || 2, Number(d.tpZ) || 0);
        } else if (nd.type === "act_spawn" && typeof taruhObjek === "function") {
          taruhObjek(d.jenis || "part_block", Number(d.x) || 0, Number(d.z) || 0, { y: Number(d.y) || 2, warna: d.color || "#38bdf8", anchored: d.anchored !== false });
        }
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
      }
      return;
    }
  // =========================================================
  // EKSPANSI NODE GDEVELOP-STYLE + DIALOGUE PRO (KOTAK 3B)
  // =========================================================
    if (nd.type === "check_random") {
      const ok = Math.random() * 100 <= (Number(d.chance) || 50);
      window.jalankanRantaiEkspansi(graph, nd.id, ok ? "out_0" : "out_1", depth + 1);
    } else if (nd.type === "check_hp") {
      const hp = typeof hpPemain !== "undefined" ? hpPemain : 100;
      const val = Number(d.value) || 0;
      const ok = d.op === ">=" ? hp >= val : (d.op === "<=" ? hp <= val : hp === val);
      window.jalankanRantaiEkspansi(graph, nd.id, ok ? "out_0" : "out_1", depth + 1);
    } else if (nd.type === "check_item") {
      let punya = false;
      if (d.itemType === "tool" && typeof daftarCustomTools !== "undefined") {
        punya = daftarCustomTools.some(t => t.nama === d.itemName);
      } else if (d.itemType === "acc" && typeof window.getOwnedAvatarItems === "function") {
        punya = window.getOwnedAvatarItems().includes(d.itemName);
      }
      window.jalankanRantaiEkspansi(graph, nd.id, punya ? "out_0" : "out_1", depth + 1);
    } else if (nd.type === "gate_and") {
      const now = performance.now();
      const rec = _expAndHits.get(nd.id) || { count: 0, ts: now };
      if (now - rec.ts > (Number(d.timeoutSec) || 1.5) * 1000) rec.count = 0;
      rec.count++;
      rec.ts = now;
      _expAndHits.set(nd.id, rec);
      if (rec.count >= 2) {
        _expAndHits.delete(nd.id);
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
      }
    } else if (nd.type === "act_wait") {
      setTimeout(() => {
        if (!(typeof modeDev !== "undefined" && modeDev)) {
          window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
        }
      }, Math.max(0.05, Number(d.sec) || 1) * 1000);
    } else if (nd.type === "act_once") {
      const lk = (plotAktifId || "def") + ":" + (d.lockId || nd.id);
      if (!_expOnceLocks.has(lk)) {
        _expOnceLocks.add(lk);
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
      }
    } else if (nd.type === "act_tween") {
      const o = cariObjByNameExp(d.targetName);
      if (o) {
        const deg = Math.PI / 180;
        const start = d.mode.includes("rot") ? o.rotation.clone() : (d.mode === "set_scale" ? o.scale.clone() : o.position.clone());
        const end = start.clone();
        if (d.mode === "add_pos") { end.x += Number(d.x) || 0; end.y += Number(d.y) || 0; end.z += Number(d.z) || 0; }
        else if (d.mode === "set_pos") end.set(Number(d.x) || 0, Number(d.y) || 0, Number(d.z) || 0);
        else if (d.mode === "add_rot") { end.x += (Number(d.x) || 0) * deg; end.y += (Number(d.y) || 0) * deg; end.z += (Number(d.z) || 0) * deg; }
        else if (d.mode === "set_scale") end.set(Math.max(0.1, Number(d.x) || 1), Math.max(0.1, Number(d.y) || 1), Math.max(0.1, Number(d.z) || 1));
        _expTweens.push({ obj: o, mode: d.mode, start, end, elapsed: 0, dur: Math.max(0.1, Number(d.durSec) || 1) });
      }
      window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
    } else if (nd.type === "act_hp") {
      const val = Number(d.value) || 0;
      if (d.target === "hp" && typeof hpPemain !== "undefined") {
        hpPemain = d.op === "add" ? Math.min(100, hpPemain + val) : (d.op === "sub" ? Math.max(0, hpPemain - val) : val);
      } else if (d.target === "stamina" && typeof staminaPemain !== "undefined") {
        staminaPemain = d.op === "add" ? Math.min(100, staminaPemain + val) : (d.op === "sub" ? Math.max(0, staminaPemain - val) : val);
      }
      window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
    } else if (nd.type === "act_env") {
      if (d.weather === "rain" && typeof toggleHujan === "function") toggleHujan(true);
      else if (d.weather === "clear" && typeof toggleHujan === "function") toggleHujan(false);
      if (d.timeOfDay !== "keep" && typeof setAtmosferScene === "function") setAtmosferScene(d.timeOfDay);
      window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
    } else if (nd.type === "act_ui_vis" && typeof daftarGuiElements !== "undefined") {
      const gEl = daftarGuiElements.find(x => x.nama === d.uiName);
      if (gEl) {
        gEl.hidden = d.action === "show" ? false : (d.action === "hide" ? true : !gEl.hidden);
        if (typeof renderSemuaGuiDiLayar === "function") renderSemuaGuiDiLayar();
      }
      window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
    } else if (nd.type === "act_give_item") {
      if (d.itemType === "acc" && typeof window.unlockAvatarAccessory === "function") {
        window.unlockAvatarAccessory(d.itemName, d.itemName);
      } else if (d.itemType === "tool" && typeof daftarCustomTools !== "undefined" && typeof normalisasiTool === "function") {
        if (!daftarCustomTools.some(t => t.nama === d.itemName)) {
          daftarCustomTools.push(normalisasiTool({ nama: d.itemName, bentuk: d.bentuk || "pedang", warna: d.warna || "#38bdf8" }));
          if (typeof renderBackpackHotbar === "function") renderBackpackHotbar();
        }
      }
      window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
    } else if (nd.type === "act_save_prog") {
      const skey = "GTA_PLAYER_PROG_" + (plotAktifId || "def") + "_" + (d.slot || "slot1");
      if (d.mode === "save") {
        localStorage.setItem(skey, JSON.stringify({
          uang: typeof totalUang !== "undefined" ? totalUang : 0,
          vars: typeof sceneVars !== "undefined" ? sceneVars : {},
          pos: typeof player !== "undefined" ? Array.of(player.position.x, player.position.y, player.position.z) : Array.of(0, 1.5, 0)
        }));
      } else {
        try {
          const p = JSON.parse(localStorage.getItem(skey) || "null");
          if (p) {
            if (typeof totalUang !== "undefined") { totalUang = p.uang; if (typeof simpanUangKeBrowser === "function") simpanUangKeBrowser(); }
            if (typeof sceneVars !== "undefined") Object.assign(sceneVars, p.vars || {});
            if (typeof player !== "undefined" && Array.isArray(p.pos)) player.position.set(p.pos.at(0), p.pos.at(1), p.pos.at(2));
          }
        } catch (e) {}
      }
      window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
    } else if (nd.type === "act_banner") {
      tampilkanBannerNotif(d.text, d.sec, d.color);
      window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
    } else if (nd.type === "npc_dialogue") {
      bukaDialogueProUpgrade(graph, nd);
    }
  };
  // =========================================================
  // EKSPANSI NODE GDEVELOP-STYLE + DIALOGUE PRO (KOTAK 4A)
  // =========================================================
  function bukaDialogueProUpgrade(graph, nd) {
    let ui = document.getElementById("player-node-dialogue-ui");
    if (!ui) {
      ui = document.createElement("div");
      ui.id = "player-node-dialogue-ui";
      ui.className = "draggable-panel";
      document.body.appendChild(ui);
    }
    const d = nd.data || {};
    const styleMode = d.dlgStyle || "npc";
    const borderCol = styleMode === "narrator" ? "#38bdf8" : (styleMode === "radio" ? "#10b981" : "#c084fc");

    ui.style.cssText =
      "position:fixed;bottom:14%;left:50%;transform:translateX(-50%);width:540px;max-width:92vw;" +
      "background:rgba(15,23,42,0.95);border:2px solid " + borderCol + ";border-radius:14px;" +
      "padding:14px 18px;color:#f8fafc;z-index:99995;display:flex;flex-direction:column;gap:10px;" +
      "box-shadow:0 16px 45px rgba(0,0,0,0.88);";

    if (d.animName && typeof window.playAnim === "function") window.playAnim(d.animName.trim(), true);

    const headerTitle = styleMode === "narrator" ? "" : ("<b style='color:" + borderCol + ";'>" + (styleMode === "radio" ? "[RADIO] " : "") + (d.speaker || "NPC") + "</b>");
    ui.innerHTML =
      "<div style='display:flex;justify-content:space-between;align-items:center;'>" +
        "<div>" + headerTitle + "</div>" +
        "<button type='button' id='nl-dlg-x' style='width:auto;margin:0;padding:2px 8px;background:#334155;'>Tutup</button>" +
      "</div>" +
      "<div id='nl-dlg-typewriter' style='font-size:12.5px;line-height:1.45;min-height:20px;'></div>" +
      "<div id='nl-dlg-btns' style='display:flex;gap:6px;flex-wrap:wrap;'></div>";

    document.getElementById("nl-dlg-x").onclick = () => { ui.style.display = "none"; };

    const fullText = String(d.text || "...");
    const twEl = document.getElementById("nl-dlg-typewriter");
    let charIdx = 0;
    clearInterval(ui._twTimer);
    ui._twTimer = setInterval(() => {
      charIdx += 2;
      if (twEl) twEl.textContent = fullText.slice(0, charIdx);
      if (charIdx >= fullText.length) clearInterval(ui._twTimer);
    }, 24);

    clearTimeout(ui._autoCloseTm);
    if (Number(d.autoCloseSec) > 0) {
      ui._autoCloseTm = setTimeout(() => { ui.style.display = "none"; }, Number(d.autoCloseSec) * 1000);
    }

    const bw = document.getElementById("nl-dlg-btns");
    const listChoices = Array.isArray(d.choices) ? d.choices : Array.of();
    listChoices.forEach((ch, idx) => {
      const reqUang = Number(d["reqMoney_" + idx]) || 0;
      const uangSkrg = typeof totalUang !== "undefined" ? totalUang : 0;
      const cukup = uangSkrg >= reqUang;

      const b = document.createElement("button");
      b.type = "button";
      b.textContent = (ch.label || ("Opsi " + (idx + 1))) + (reqUang > 0 ? " ($" + reqUang + ")" : "");
      b.disabled = !cukup;
      b.style.cssText =
        "width:auto;margin:0;padding:6px 12px;border-radius:8px;font-weight:700;" +
        (cukup ? "background:linear-gradient(135deg,#6b21a8,#0284c7);color:#fff;" : "background:#334155;color:#64748b;cursor:not-allowed;");

      b.onclick = () => {
        if (!cukup) return;
        if (reqUang > 0 && typeof totalUang !== "undefined") totalUang -= reqUang;
        if (ch.rewardMoney && typeof totalUang !== "undefined") totalUang += Number(ch.rewardMoney) || 0;
        if (typeof simpanUangKeBrowser === "function") simpanUangKeBrowser();
        if (ch.varName && ch.varName.includes("=") && typeof sceneVars !== "undefined") {
          const [vk, vv] = ch.varName.split("=");
          sceneVars[vk.trim()] = vv.trim() === "true" ? true : (vv.trim() === "false" ? false : (!isNaN(Number(vv)) ? Number(vv) : vv.trim()));
          if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true);
        }
        if (ch.accId && typeof window.unlockAvatarAccessory === "function") window.unlockAvatarAccessory(ch.accId.trim(), ch.accId.trim());
        ui.style.display = "none";
        window.jalankanRantaiEkspansi(graph, nd.id, "out_" + idx, 1);
      };
      bw.appendChild(b);
    });
  }
  // =========================================================
  // EKSPANSI NODE GDEVELOP-STYLE + DIALOGUE PRO (KOTAK 4B)
  // =========================================================
  document.addEventListener("click", e => {
    if ((typeof modeDev !== "undefined" && modeDev) || !Array.isArray(window.daftarDialogGraph)) return;
    const el = e.target.closest("[data-gui-id]");
    if (!el || typeof daftarGuiElements === "undefined") return;
    const gItem = daftarGuiElements.find(x => x.id === el.dataset.guiId);
    const namaBtn = gItem ? String(gItem.nama || "").trim() : "";
    if (!namaBtn) return;

    window.daftarDialogGraph.forEach(g => {
      if (g.aktif === false) return;
      const nodes = Array.isArray(g.nodes) ? g.nodes : Array.of();
      nodes.forEach(nd => {
        if (nd.type === "on_ui_click" && String((nd.data && nd.data.uiName) || "").trim() === namaBtn) {
          window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
        }
      });
    });
  }, true);

  const _rayClick3D = new THREE.Raycaster();
  const _mouseClick3D = new THREE.Vector2();
  window.addEventListener("mousedown", e => {
    if ((typeof modeDev !== "undefined" && modeDev) || e.button !== 0 || e.target.tagName !== "CANVAS") return;
    if (typeof camera === "undefined" || typeof semuaObjekKota === "undefined" || !Array.isArray(window.daftarDialogGraph)) return;

    const adaNodeKlik3D = window.daftarDialogGraph.some(g => g.aktif !== false && g.nodes.some(n => n.type === "on_obj_click"));
    if (!adaNodeKlik3D) return;

    _mouseClick3D.x = (e.clientX / window.innerWidth) * 2 - 1;
    _mouseClick3D.y = -(e.clientY / window.innerHeight) * 2 + 1;
    _rayClick3D.setFromCamera(_mouseClick3D, camera);
    const hits = _rayClick3D.intersectObjects(semuaObjekKota, true);
    if (!hits.length) return;

    let hitObj = hits.at(0).object;
    while (hitObj && !hitObj.userData.jenis && hitObj.parent) hitObj = hitObj.parent;
    const hitName = hitObj ? (hitObj.userData.namaCustom || hitObj.userData.jenis) : "";
    if (!hitName) return;

    window.daftarDialogGraph.forEach(g => {
      if (g.aktif === false) return;
      g.nodes.filter(n => n.type === "on_obj_click").forEach(nd => {
        const d = nd.data || {};
        if (String(d.targetName || "").trim() !== hitName) return;
        if (typeof player !== "undefined" && player.position.distanceTo(hitObj.position) > (Number(d.maxDist) || 12)) return;
        window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
      });
    });
  });

  let _prevInVeh = false;
  let _hpLowFired = false;
  let _lastPidExp = null;

  setInterval(() => {
    const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
    if (pid !== _lastPidExp) {
      _lastPidExp = pid;
      _expOnceLocks.clear();
      _hpLowFired = false;
    }

    for (let i = _expTweens.length - 1; i >= 0; i--) {
      const tw = _expTweens[i];
      tw.elapsed += 0.05;
      const u = Math.min(1, tw.elapsed / tw.dur);
      const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      if (tw.mode.includes("rot")) {
        tw.obj.rotation.set(
          tw.start.x + (tw.end.x - tw.start.x) * ease,
          tw.start.y + (tw.end.y - tw.start.y) * ease,
          tw.start.z + (tw.end.z - tw.start.z) * ease
        );
      } else if (tw.mode === "set_scale") {
        tw.obj.scale.lerpVectors(tw.start, tw.end, ease);
      } else {
        tw.obj.position.lerpVectors(tw.start, tw.end, ease);
      }
      if (u >= 1) _expTweens.splice(i, 1);
    }

    if ((typeof modeDev !== "undefined" && modeDev) || !pid || !Array.isArray(window.daftarDialogGraph)) return;

    const inVeh = (typeof mengemudiRakitan !== "undefined" && mengemudiRakitan) || (typeof diDalamMobil !== "undefined" && diDalamMobil);
    const vehChanged = inVeh !== _prevInVeh;
    _prevInVeh = inVeh;

    window.daftarDialogGraph.forEach(g => {
      if (g.aktif === false) return;
      g.nodes.forEach(nd => {
        const d = nd.data || {};
        if (nd.type === "on_hp_low" && typeof hpPemain !== "undefined") {
          const low = hpPemain <= (Number(d.threshold) || 0);
          if (low && !_hpLowFired) { _hpLowFired = true; window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0); }
          else if (!low) _hpLowFired = false;
        } else if (nd.type === "on_vehicle" && vehChanged) {
          if ((d.state === "enter" && inVeh) || (d.state === "exit" && !inVeh)) {
            window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
          }
        }
      });
    });
  }, 50);
})();
// =========================================================
// PATCH FINAL: FIX TOMBOL HAPUS NODE (X) & AKTIFKAN EKSPANSI
// =========================================================
(function fixTombolHapusDanEkspansiNode() {
  // 1. Perbaiki klik tombol 'x' pada kartu node agar tidak tertelan drag header
  document.addEventListener("pointerdown", e => {
    const btnDel = e.target.closest("[data-del-nd]");
    if (!btnDel) return;
    e.stopImmediatePropagation();
    e.preventDefault();

    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    if (!g) return;
    const id = btnDel.getAttribute("data-del-nd");
    g.nodes = (g.nodes || []).filter(x => x.id !== id);
    g.wires = (g.wires || []).filter(w => w.fromNode !== id && w.toNode !== id);
    if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
    if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
  }, true);

  // 2. Pastikan seluruh opsi dropdown ekspansi selalu terpasang saat jendela dibuka
  const _prevBuka = window.bukaDialogueNodeEditor;
  window.bukaDialogueNodeEditor = function () {
    if (typeof _prevBuka === "function") _prevBuka();
    const selMap = {
      "nl-add-ev": [["on_ui_click", "Klik Tombol UI"], ["on_obj_click", "Klik Objek 3D"], ["on_hp_low", "HP Pemain <= X"], ["on_vehicle", "Naik/Turun Kendaraan"]],
      "nl-add-cd": [["check_random", "Peluang Acak (%)"], ["check_hp", "Cek HP Pemain"], ["check_item", "Punya Tool/Aksesori"], ["gate_and", "Gerbang AND (2 Input)"]],
      "nl-add-ac": [["act_wait", "Wait / Tunggu (Detik)"], ["act_once", "Trigger Once (1x)"], ["act_tween", "Smooth Tween Objek"], ["act_hp", "Ubah HP / Stamina"], ["act_env", "Ubah Cuaca & Waktu"], ["act_ui_vis", "Tampil/Sembunyi UI"], ["act_give_item", "Beri Tool / Aksesori"], ["act_save_prog", "Save / Load Progress"], ["act_banner", "Banner Notifikasi"]]
    };
    Object.keys(selMap).forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      selMap[id].forEach(p => {
        if (!el.querySelector("option[value='" + p[0] + "']")) {
          const o = document.createElement("option");
          o.value = p[0];
          o.textContent = p[1];
          el.appendChild(o);
        }
      });
    });
  };

  // 3. Pastikan semua Event bawaan (Jarak, Tombol, Start, Timer, Saklar) juga meneruskan ke rantai ekspansi
  if (typeof window.jalankanRantaiEkspansi === "function") {
    window.addEventListener("keydown", e => {
      if ((typeof modeDev !== "undefined" && modeDev) || !plotAktifId) return;
      const tag = document.activeElement ? document.activeElement.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      (window.daftarDialogGraph || []).forEach(g => {
        if (g.aktif === false) return;
        (g.nodes || []).filter(n => n.type === "on_key").forEach(nd => {
          const d = nd.data || {};
          if ((d.keyCode || "KeyF").toLowerCase() === e.code.toLowerCase()) {
            window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
          }
        });
      });
    });
  }
})();
// =========================================================
// PENGAKTIF INSPECTOR & EKSEKUTOR 17 NODE BARU (TEMPEL PALING BAWAH)
// =========================================================
(function aktifkanFull17NodeBaru() {
  const _renderLama = window.renderDialogueNodeCanvas;
  window.renderDialogueNodeCanvas = function () {
    if (typeof _renderLama === "function") _renderLama();
    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    const box = document.getElementById("nl-inspector");
    const sel = document.querySelector(".nl-card.sel");
    if (!g || !box || !sel) return;

    const nd = g.nodes.find(n => n.id === sel.dataset.nodeId);
    if (!nd) return;
    const d = nd.data || {};
    const titleCard = sel.querySelector(".nl-chead span");

    const setField = (judul, listFields) => {
      if (titleCard) titleCard.textContent = judul;
      box.innerHTML = "<b style='color:#facc15;'>" + judul + "</b>";
      listFields.forEach(f => {
        const w = document.createElement("label");
        w.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
        w.innerHTML = "<span>" + f[0] + "</span>" + (f[2] === "sel"
          ? "<select style='margin:0;'>" + f[3].map(o => "<option value='" + o[0] + "'" + (String(d[f[1]]) === String(o[0]) ? " selected" : "") + ">" + o[1] + "</option>").join("") + "</select>"
          : "<input type='" + (f[2] || "text") + "' step='0.1' value='" + (d[f[1]] ?? "") + "' style='margin:0;'>");
        const ctrl = w.querySelector("input,select");
        ctrl.oninput = ctrl.onchange = e => {
          d[f[1]] = f[2] === "number" ? (parseFloat(e.target.value) || 0) : e.target.value;
          if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
        };
        box.appendChild(w);
      });
    };

    if (nd.type === "on_ui_click") setField("Ev: Klik Tombol UI", [["Nama ID Tombol UI:", "uiName"]]);
    else if (nd.type === "on_obj_click") setField("Ev: Klik Objek 3D", [["Nama Objek 3D:", "targetName"], ["Jarak Maks (m):", "maxDist", "number"]]);
    else if (nd.type === "on_hp_low") setField("Ev: HP Pemain <= X", [["Batas HP:", "threshold", "number"]]);
    else if (nd.type === "on_vehicle") setField("Ev: Kendaraan", [["Kondisi:", "state", "sel", [["enter", "Saat Naik"], ["exit", "Saat Turun"]]]]);
    else if (nd.type === "check_random") setField("Cek: Peluang Acak %", [["Persentase True (1-100):", "chance", "number"]]);
    else if (nd.type === "check_hp") setField("Cek: HP Pemain", [["Operator:", "op", "sel", [[">=", ">="], ["<=", "<="], ["==", "=="]]], ["Nilai HP:", "value", "number"]]);
    else if (nd.type === "check_item") setField("Cek: Tool / Aksesori", [["Jenis:", "itemType", "sel", [["tool", "Tool di Tas"], ["acc", "Aksesori Avatar"]]], ["Nama Tool / ID Acc:", "itemName"]]);
    else if (nd.type === "gate_and") setField("Logika: AND", [["Timeout Sinkron (s):", "timeoutSec", "number"]]);
    else if (nd.type === "act_wait") setField("Flow: Wait / Tunggu", [["Durasi Tunggu (detik):", "sec", "number"]]);
    else if (nd.type === "act_once") setField("Flow: Trigger Once", [["ID Kunci Unik:", "lockId"]]);
    else if (nd.type === "act_tween") setField("Act: Smooth Tween", [["Nama Objek 3D:", "targetName"], ["Mode:", "mode", "sel", [["add_pos", "Geser Halus (+XYZ)"], ["set_pos", "Ke Koordinat"], ["add_rot", "Putar Halus (+Deg)"], ["set_scale", "Ubah Skala"]]], ["Target X:", "x", "number"], ["Target Y:", "y", "number"], ["Target Z:", "z", "number"], ["Durasi (detik):", "durSec", "number"]]);
    else if (nd.type === "act_hp") setField("Act: Ubah HP/Stamina", [["Target:", "target", "sel", [["hp", "HP Pemain"], ["stamina", "Stamina"]]], ["Operasi:", "op", "sel", [["add", "Tambah (+)"], ["sub", "Kurangi (-)"], ["set", "Set (=)"]]], ["Nilai:", "value", "number"]]);
    else if (nd.type === "act_env") setField("Act: Cuaca & Waktu", [["Cuaca:", "weather", "sel", [["keep", "Tetap"], ["rain", "Hujan"], ["clear", "Cerah"]]], ["Waktu:", "timeOfDay", "sel", [["keep", "Tetap"], ["siang", "Siang"], ["sore", "Sore"], ["malam", "Malam"], ["neon", "Neon Night"]]]]);
    else if (nd.type === "act_ui_vis") setField("Act: Tampil/Sembunyi UI", [["Nama ID UI:", "uiName"], ["Aksi:", "action", "sel", [["show", "Tampilkan"], ["hide", "Sembunyikan"], ["toggle", "Toggle"]]]]);
    else if (nd.type === "act_give_item") setField("Act: Beri Tool/Aksesori", [["Jenis:", "itemType", "sel", [["tool", "Tool Baru ke Tas"], ["acc", "Aksesori Avatar"]]], ["Nama Tool / ID Acc:", "itemName"], ["Bentuk Tool:", "bentuk", "sel", [["pedang", "Pedang"], ["tongkat", "Tongkat"], ["palu", "Palu"], ["pistol", "Blaster"], ["senter", "Senter"]]], ["Warna:", "warna", "color"]]);
    else if (nd.type === "act_save_prog") setField("Act: Save/Load Progress", [["Mode:", "mode", "sel", [["save", "Save Progress"], ["load", "Load Progress"]]], ["Nama Slot:", "slot"]]);
    else if (nd.type === "act_banner") setField("Act: Banner Notifikasi", [["Teks Pengumuman:", "text"], ["Durasi (detik):", "sec", "number"], ["Warna:", "color", "color"]]);
  };
})();
// =========================================================
// PENYAMBUNG FINAL: TAMPILKAN 17 FITUR BARU DI DROPDOWN & CANVAS
// =========================================================
(function sambungkan17FiturBaruKeUI() {
  const TAMBAHAN_DROPDOWN = {
    "nl-add-ev": [
      ["on_ui_click", "Klik Tombol UI"],
      ["on_obj_click", "Klik Objek 3D"],
      ["on_hp_low", "HP Pemain <= X"],
      ["on_vehicle", "Naik/Turun Kendaraan"]
    ],
    "nl-add-cd": [
      ["check_random", "Peluang Acak (%)"],
      ["check_hp", "Cek HP Pemain"],
      ["check_item", "Punya Tool/Aksesori"],
      ["gate_and", "Gerbang AND (2 Input)"]
    ],
    "nl-add-ac": [
      ["act_wait", "Wait / Tunggu (Detik)"],
      ["act_once", "Trigger Once (1x)"],
      ["act_tween", "Smooth Tween Objek"],
      ["act_hp", "Ubah HP / Stamina"],
      ["act_env", "Ubah Cuaca & Waktu"],
      ["act_ui_vis", "Tampil/Sembunyi UI"],
      ["act_give_item", "Beri Tool / Aksesori"],
      ["act_save_prog", "Save / Load Progress"],
      ["act_banner", "Banner Notifikasi"]
    ]
  };

  function isiOpsiTambahan() {
    Object.keys(TAMBAHAN_DROPDOWN).forEach(id => {
      const sel = document.getElementById(id);
      if (!sel) return;
      TAMBAHAN_DROPDOWN[id].forEach(pair => {
        if (!sel.querySelector("option[value='" + pair[0] + "']")) {
          const opt = document.createElement("option");
          opt.value = pair[0];
          opt.textContent = pair[1];
          sel.appendChild(opt);
        }
      });
    });
  }

  // Pantau saat modal Node & Dialog dibuka, langsung isi dropdown-nya
  const _bukaAsli = window.bukaDialogueNodeEditor;
  window.bukaDialogueNodeEditor = function () {
    if (typeof _bukaAsli === "function") _bukaAsli();
    isiOpsiTambahan();
  };

  // Pastikan node baru langsung punya data default & ter-render rapi
  const _renderAsli = window.renderDialogueNodeCanvas;
  window.renderDialogueNodeCanvas = function () {
    isiOpsiTambahan();
    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    if (g && Array.isArray(g.nodes)) {
      g.nodes.forEach(nd => {
        if (!nd.data) nd.data = {};
        if (!Array.isArray(nd.outputs) || nd.outputs.length === 0) {
          nd.outputs = (nd.type === "check_random" || nd.type === "check_hp" || nd.type === "check_item")
            ? [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }]
            : [{ id: "out_0", label: "Next" }];
        }
        if (nd.type.startsWith("on_")) nd.cat = "event";
        else if (nd.type.startsWith("check_") || nd.type === "gate_and") nd.cat = "condition";
        else if (nd.type.startsWith("act_")) nd.cat = "action";
      });
    }
    if (typeof _renderAsli === "function") _renderAsli();
  };
})();
// =========================================================
// PATCH TOTAL: GABUNGKAN SEMUA 17 NODE BARU KE KATALOG & UI
// =========================================================
(function gabungSemuaNodeBaruKeStudio() {
  const EXTRA_NODES = {
    on_ui_click: { cat: "event", title: "Ev: Klik Tombol UI", defData: { uiName: "BUTTON_1" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    on_obj_click: { cat: "event", title: "Ev: Klik Objek 3D", defData: { targetName: "Pintu1", maxDist: 10 }, defOutputs: [{ id: "out_0", label: "Next" }] },
    on_hp_low: { cat: "event", title: "Ev: HP Pemain <= X", defData: { threshold: 0 }, defOutputs: [{ id: "out_0", label: "Next" }] },
    on_vehicle: { cat: "event", title: "Ev: Naik/Turun Kendaraan", defData: { state: "enter" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    check_random: { cat: "condition", title: "Cek: Peluang Acak (%)", defData: { chance: 50 }, defOutputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] },
    check_hp: { cat: "condition", title: "Cek: HP Pemain", defData: { op: ">=", value: 50 }, defOutputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] },
    check_item: { cat: "condition", title: "Cek: Punya Tool/Aksesori", defData: { itemType: "tool", itemName: "Pedang" }, defOutputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] },
    gate_and: { cat: "condition", title: "Logika: AND (2 Syarat)", defData: { timeoutSec: 1.5 }, defOutputs: [{ id: "out_0", label: "Both True" }] },
    act_wait: { cat: "action", title: "Flow: Wait / Tunggu (s)", defData: { sec: 2.0 }, defOutputs: [{ id: "out_0", label: "After" }] },
    act_once: { cat: "action", title: "Flow: Trigger Once", defData: { lockId: "once_1" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_tween: { cat: "action", title: "Act: Smooth Tween Objek", defData: { targetName: "Pintu1", mode: "add_pos", x: 0, y: 4, z: 0, durSec: 1.2 }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_hp: { cat: "action", title: "Act: Ubah HP / Stamina", defData: { target: "hp", op: "add", value: 25 }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_env: { cat: "action", title: "Act: Cuaca & Waktu", defData: { weather: "keep", timeOfDay: "keep" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_ui_vis: { cat: "action", title: "Act: Tampil/Sembunyi UI", defData: { uiName: "HUD_1", action: "toggle" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_give_item: { cat: "action", title: "Act: Beri Tool/Aksesori", defData: { itemType: "tool", itemName: "Pedang Sakti", bentuk: "pedang", warna: "#38bdf8" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_save_prog: { cat: "action", title: "Act: Save/Load Progress", defData: { mode: "save", slot: "slot1" }, defOutputs: [{ id: "out_0", label: "Next" }] },
    act_banner: { cat: "action", title: "Act: Banner Notifikasi", defData: { text: "Misi Baru Dimulai!", sec: 3.5, color: "#38bdf8" }, defOutputs: [{ id: "out_0", label: "Next" }] }
  };

  function perbaruiDropdownDanHandler() {
    const mapDrop = {
      "nl-add-ev": [["on_ui_click", "Klik Tombol UI"], ["on_obj_click", "Klik Objek 3D"], ["on_hp_low", "HP Pemain <= X"], ["on_vehicle", "Naik/Turun Kendaraan"]],
      "nl-add-cd": [["check_random", "Peluang Acak (%)"], ["check_hp", "Cek HP Pemain"], ["check_item", "Punya Tool/Aksesori"], ["gate_and", "Gerbang AND (2 Input)"]],
      "nl-add-ac": [["act_wait", "Wait / Tunggu (Detik)"], ["act_once", "Trigger Once (1x)"], ["act_tween", "Smooth Tween Objek"], ["act_hp", "Ubah HP / Stamina"], ["act_env", "Ubah Cuaca & Waktu"], ["act_ui_vis", "Tampil/Sembunyi UI"], ["act_give_item", "Beri Tool / Aksesori"], ["act_save_prog", "Save / Load Progress"], ["act_banner", "Banner Notifikasi"]]
    };

    Object.keys(mapDrop).forEach(selId => {
      const sel = document.getElementById(selId);
      if (!sel) return;
      mapDrop[selId].forEach(pair => {
        if (!sel.querySelector("option[value='" + pair[0] + "']")) {
          const opt = document.createElement("option");
          opt.value = pair[0];
          opt.textContent = pair[1];
          sel.appendChild(opt);
        }
      });

      // Tangkap pilihan node baru sebelum handler bawaan berjalan
      if (!sel.dataset.extraHooked) {
        sel.dataset.extraHooked = "1";
        sel.addEventListener("change", e => {
          const key = e.target.value;
          const spec = EXTRA_NODES[key];
          if (!spec) return;
          e.stopImmediatePropagation();
          e.target.value = "";
          const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
          if (!g) return;
          g.nodes.push({
            id: "nd_" + Date.now() + "_" + Math.floor(Math.random() * 999),
            cat: spec.cat,
            type: key,
            x: 160 + Math.round(Math.random() * 60),
            y: 120 + Math.round(Math.random() * 60),
            data: JSON.parse(JSON.stringify(spec.defData)),
            outputs: JSON.parse(JSON.stringify(spec.defOutputs))
          });
          if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
          if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
        }, true);
      }
    });
  }

  // Jalankan segera dan setiap kali modal studio muncul di layar
  setInterval(() => {
    const modal = document.getElementById("node-logic-studio-modal");
    if (modal && getComputedStyle(modal).display !== "none") {
      perbaruiDropdownDanHandler();
    }
  }, 300);
})();
// =========================================================
// UNIVERSAL INSPECTOR: SEMUA EVENT TRIGGER & TARGET PICKER
// =========================================================
(function universalEventAndTargetInspector() {
  function kumpulkanDaftarTargetPlot() {
    const hasil = [];
    if (typeof daftarNpcPlot !== "undefined" && Array.isArray(daftarNpcPlot)) {
      daftarNpcPlot.forEach(n => { if (n.nama) hasil.push(n.nama); });
    }
    if (typeof semuaObjekKota !== "undefined" && Array.isArray(semuaObjekKota)) {
      semuaObjekKota.forEach(m => {
        const nm = m.userData.namaCustom || m.userData.jenis;
        if (nm && !hasil.includes(nm)) hasil.push(nm);
      });
    }
    return hasil;
  }

  function kumpulkanDaftarUIPlot() {
    if (typeof daftarGuiElements === "undefined" || !Array.isArray(daftarGuiElements)) return [];
    return daftarGuiElements.map(g => g.nama).filter(Boolean);
  }

  function kumpulkanDaftarAnimPlot() {
    if (typeof daftarAnim === "undefined" || !Array.isArray(daftarAnim)) return [];
    return daftarAnim.map(a => a.nama).filter(Boolean);
  }

  document.addEventListener("pointerdown", e => {
    const card = e.target.closest(".nl-card");
    if (!card || e.target.closest("[data-del-nd]")) return;

    setTimeout(() => {
      const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
      const box = document.getElementById("nl-inspector");
      if (!g || !box) return;
      const nd = g.nodes.find(n => n.id === card.dataset.nodeId);
      if (!nd) return;
      if (!nd.data) nd.data = {};
      const d = nd.data;

      // Daftar spesifikasi lengkap untuk SEMUA Event Trigger + Node Baru
      const ALL_EVENT_FORMS = {
        on_proximity: { title: "Ev: Jarak / Sentuh NPC & Objek", fields: [["Target NPC / Objek:", "targetName", "target"], ["Radius Deteksi (m):", "radius", "number"], ["Mode Trigger:", "triggerMode", "sel", [["enter", "Sekali Masuk Area"], ["stay", "Terus Selama Dekat"]]]] },
        on_key: { title: "Ev: Tekan Tombol Keyboard", fields: [["Kode Tombol (KeyF, KeyE, Space):", "keyCode", "text"], ["Wajib Dekat Target (kosong = bebas):", "targetName", "target"], ["Radius Maksimal (m):", "radius", "number"]] },
        on_start: { title: "Ev: Mulai Plot (On Start)", fields: [["Jeda Waktu Mulai (detik):", "delaySec", "number"]] },
        on_timer: { title: "Ev: Timer Berulang (Loop)", fields: [["Interval Ulang (detik):", "intervalSec", "number"]] },
        on_switch: { title: "Ev: Saklar / Tombol 3D", fields: [["Nama Saklar / Push Button:", "switchName", "target"], ["Kondisi:", "mode", "sel", [["on", "Saat Menyala (ON)"], ["off", "Saat Mati (OFF)"]]]] },
        on_obj_click: { title: "Ev: Klik Objek 3D", fields: [["Nama Objek 3D:", "targetName", "target"], ["Jarak Maks Klik (m):", "maxDist", "number"]] },
        on_ui_click: { title: "Ev: Klik Tombol UI", fields: [["Nama ID Tombol UI:", "uiName", "ui"]] },
        on_hp_low: { title: "Ev: HP Pemain <= X", fields: [["Batas HP (0 = Mati):", "threshold", "number"]] },
        on_vehicle: { title: "Ev: Naik / Turun Kendaraan", fields: [["Kondisi:", "state", "sel", [["enter", "Saat Naik Kursi"], ["exit", "Saat Turun"]]]] },
        check_random: { title: "Cek: Peluang Acak (%)", fields: [["Persentase True (1-100):", "chance", "number"]] },
        check_hp: { title: "Cek: HP Pemain", fields: [["Operator:", "op", "sel", [[">=", ">="], ["<=", "<="], ["==", "=="]]], ["Nilai HP:", "value", "number"]] },
        check_item: { title: "Cek: Punya Tool / Aksesori", fields: [["Jenis:", "itemType", "sel", [["tool", "Tool di Tas"], ["acc", "Aksesori Avatar"]]], ["Nama Tool / ID Aksesori:", "itemName", "text"]] },
        gate_and: { title: "Logika: AND (2 Input)", fields: [["Timeout Sinkron (detik):", "timeoutSec", "number"]] },
        act_wait: { title: "Flow: Wait / Tunggu (s)", fields: [["Tunggu Selama (detik):", "sec", "number"]] },
        act_once: { title: "Flow: Trigger Once (1x)", fields: [["ID Kunci Unik:", "lockId", "text"]] },
        act_tween: { title: "Act: Smooth Tween Objek", fields: [["Nama Objek 3D:", "targetName", "target"], ["Mode:", "mode", "sel", [["add_pos", "Geser Halus (+XYZ)"], ["set_pos", "Ke Koordinat"], ["add_rot", "Putar Halus (+Deg)"], ["set_scale", "Ubah Skala"]]], ["Target X:", "x", "number"], ["Target Y:", "y", "number"], ["Target Z:", "z", "number"], ["Durasi (detik):", "durSec", "number"]] },
        act_hp: { title: "Act: Ubah HP / Stamina", fields: [["Target:", "target", "sel", [["hp", "HP Pemain"], ["stamina", "Stamina"]]], ["Operasi:", "op", "sel", [["add", "Tambah (+)"], ["sub", "Kurangi (-)"], ["set", "Set (=)"]]], ["Nilai:", "value", "number"]] },
        act_env: { title: "Act: Cuaca & Waktu", fields: [["Cuaca:", "weather", "sel", [["keep", "Tetap"], ["rain", "Hujan"], ["clear", "Cerah"]]], ["Waktu:", "timeOfDay", "sel", [["keep", "Tetap"], ["siang", "Siang"], ["sore", "Sore"], ["malam", "Malam"], ["neon", "Neon Night"]]]] },
        act_ui_vis: { title: "Act: Tampil / Sembunyi UI", fields: [["Nama ID Elemen UI:", "uiName", "ui"], ["Aksi:", "action", "sel", [["show", "Tampilkan"], ["hide", "Sembunyikan"], ["toggle", "Toggle"]]]] },
        act_give_item: { title: "Act: Beri Tool / Aksesori", fields: [["Jenis:", "itemType", "sel", [["tool", "Tool Baru ke Tas"], ["acc", "Aksesori Avatar"]]], ["Nama Tool / ID Acc:", "itemName", "text"], ["Bentuk Tool:", "bentuk", "sel", [["pedang", "Pedang"], ["tongkat", "Tongkat"], ["palu", "Palu"], ["pistol", "Blaster"], ["senter", "Senter"]]], ["Warna:", "warna", "color"]] },
        act_save_prog: { title: "Act: Save / Load Progress", fields: [["Mode:", "mode", "sel", [["save", "Save Progress"], ["load", "Load Progress"]]], ["Nama Slot:", "slot", "text"]] },
        act_banner: { title: "Act: Banner Notifikasi", fields: [["Teks Pengumuman:", "text", "text"], ["Durasi (detik):", "sec", "number"], ["Warna Bingkai:", "color", "color"]] }
      };

      const spec = ALL_EVENT_FORMS[nd.type];
      if (!spec) return;

      const titleEl = card.querySelector(".nl-chead span");
      if (titleEl) titleEl.textContent = spec.title;
      box.innerHTML = "<b style='color:#facc15;'>" + spec.title + "</b>";

      spec.fields.forEach(f => {
        const [label, key, tipe, opts] = f;
        const wrap = document.createElement("label");
        wrap.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
        wrap.innerHTML = "<span>" + label + "</span>";

        const updateVal = val => {
          d[key] = tipe === "number" ? (parseFloat(val) || 0) : val;
          if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
          const desc = card.querySelector(".nl-desc");
          if (desc) desc.textContent = Object.keys(d).map(k => k + ":" + d[k]).slice(0, 2).join(" | ");
        };

        if (tipe === "sel") {
          const s = document.createElement("select");
          s.style.margin = "0";
          opts.forEach(o => {
            const op = document.createElement("option");
            op.value = o[0];
            op.textContent = o[1];
            if (String(d[key]) === String(o[0])) op.selected = true;
            s.appendChild(op);
          });
          s.onchange = ev => updateVal(ev.target.value);
          wrap.appendChild(s);
        } else {
          const inp = document.createElement("input");
          inp.type = tipe === "number" ? "number" : (tipe === "color" ? "color" : "text");
          inp.step = "0.1";
          inp.value = d[key] !== undefined ? d[key] : "";
          inp.style.margin = "0";
          inp.oninput = ev => updateVal(ev.target.value);
          wrap.appendChild(inp);

          // Jika tipe adalah "target" atau "ui", tambahkan dropdown cepat dari objek/NPC/UI yang ada di plot!
          if (tipe === "target" || tipe === "ui") {
            const saran = tipe === "target" ? kumpulkanDaftarTargetPlot() : kumpulkanDaftarUIPlot();
            if (saran.length > 0) {
              const pick = document.createElement("select");
              pick.style.cssText = "margin:2px 0 0 0;padding:2px 4px;font-size:10px;background:#1e293b;color:#38bdf8;";
              pick.innerHTML = "<option value=''>-- Pilih Cepat dari Plot --</option>" +
                saran.map(nm => "<option value='" + nm + "'>" + nm + "</option>").join("");
              pick.onchange = ev => {
                if (!ev.target.value) return;
                inp.value = ev.target.value;
                updateVal(ev.target.value);
              };
              wrap.appendChild(pick);
            }
          }
        }
        box.appendChild(wrap);
      });
    }, 25);
  }, true);
})();
// =========================================================
// FIX INSPECTOR & EKSEKUTOR KLIK OBJEK 3D (TEMPEL PALING BAWAH)
// =========================================================
(function fixInspectorDanKlik3DPalingBawah() {
  function isiFormInspectorUniversal(nd, card) {
    const box = document.getElementById("nl-inspector");
    if (!box || !nd) return;
    if (!nd.data) nd.data = {};
    const d = nd.data;

    const daftarTarget = [];
    if (typeof daftarNpcPlot !== "undefined") daftarNpcPlot.forEach(n => { if (n.nama) daftarTarget.push(n.nama); });
    if (typeof semuaObjekKota !== "undefined") semuaObjekKota.forEach(m => {
      const nm = m.userData.namaCustom || m.userData.jenis;
      if (nm && !daftarTarget.includes(nm)) daftarTarget.push(nm);
    });
    const daftarUI = typeof daftarGuiElements !== "undefined" ? daftarGuiElements.map(g => g.nama).filter(Boolean) : [];

    const FORMS = {
      on_obj_click: { title: "Ev: Klik Objek 3D", fields: [["Nama Objek 3D:", "targetName", "target"], ["Jarak Maks Klik (m):", "maxDist", "number"]] },
      on_ui_click: { title: "Ev: Klik Tombol UI", fields: [["Nama ID Tombol UI:", "uiName", "ui"]] },
      on_hp_low: { title: "Ev: HP Pemain <= X", fields: [["Batas HP (0 = Mati):", "threshold", "number"]] },
      on_vehicle: { title: "Ev: Kendaraan", fields: [["Kondisi:", "state", "sel", [["enter", "Saat Naik Kursi"], ["exit", "Saat Turun"]]]] },
      check_random: { title: "Cek: Peluang Acak (%)", fields: [["Persentase True (1-100):", "chance", "number"]] },
      check_hp: { title: "Cek: HP Pemain", fields: [["Operator:", "op", "sel", [[">=", ">="], ["<=", "<="], ["==", "=="]]], ["Nilai HP:", "value", "number"]] },
      check_item: { title: "Cek: Tool / Aksesori", fields: [["Jenis:", "itemType", "sel", [["tool", "Tool di Tas"], ["acc", "Aksesori Avatar"]]], ["Nama Tool / ID Acc:", "itemName", "text"]] },
      gate_and: { title: "Logika: AND (2 Input)", fields: [["Timeout Sinkron (detik):", "timeoutSec", "number"]] },
      act_wait: { title: "Flow: Wait / Tunggu (s)", fields: [["Tunggu Selama (detik):", "sec", "number"]] },
      act_once: { title: "Flow: Trigger Once (1x)", fields: [["ID Kunci Unik:", "lockId", "text"]] },
      act_tween: { title: "Act: Smooth Tween Objek", fields: [["Nama Objek 3D:", "targetName", "target"], ["Mode:", "mode", "sel", [["add_pos", "Geser Halus (+XYZ)"], ["set_pos", "Ke Koordinat"], ["add_rot", "Putar Halus (+Deg)"], ["set_scale", "Ubah Skala"]]], ["Target X:", "x", "number"], ["Target Y:", "y", "number"], ["Target Z:", "z", "number"], ["Durasi (detik):", "durSec", "number"]] },
      act_hp: { title: "Act: Ubah HP / Stamina", fields: [["Target:", "target", "sel", [["hp", "HP Pemain"], ["stamina", "Stamina"]]], ["Operasi:", "op", "sel", [["add", "Tambah (+)"], ["sub", "Kurangi (-)"], ["set", "Set (=)"]]], ["Nilai:", "value", "number"]] },
      act_env: { title: "Act: Cuaca & Waktu", fields: [["Cuaca:", "weather", "sel", [["keep", "Tetap"], ["rain", "Hujan"], ["clear", "Cerah"]]], ["Waktu:", "timeOfDay", "sel", [["keep", "Tetap"], ["siang", "Siang"], ["sore", "Sore"], ["malam", "Malam"], ["neon", "Neon Night"]]]] },
      act_ui_vis: { title: "Act: Tampil / Sembunyi UI", fields: [["Nama ID UI:", "uiName", "ui"], ["Aksi:", "action", "sel", [["show", "Tampilkan"], ["hide", "Sembunyikan"], ["toggle", "Toggle"]]]] },
      act_give_item: { title: "Act: Beri Tool / Aksesori", fields: [["Jenis:", "itemType", "sel", [["tool", "Tool Baru ke Tas"], ["acc", "Aksesori Avatar"]]], ["Nama Tool / ID Acc:", "itemName", "text"], ["Bentuk Tool:", "bentuk", "sel", [["pedang", "Pedang"], ["tongkat", "Tongkat"], ["palu", "Palu"], ["pistol", "Blaster"], ["senter", "Senter"]]], ["Warna:", "warna", "color"]] },
      act_save_prog: { title: "Act: Save / Load Progress", fields: [["Mode:", "mode", "sel", [["save", "Save Progress"], ["load", "Load Progress"]]], ["Nama Slot:", "slot", "text"]] },
      act_banner: { title: "Act: Banner Notifikasi", fields: [["Teks Pengumuman:", "text", "text"], ["Durasi (detik):", "sec", "number"], ["Warna Bingkai:", "color", "color"]] }
    };

    const spec = FORMS[nd.type];
    if (!spec) return;

    if (card) {
      const h = card.querySelector(".nl-chead span");
      if (h) h.textContent = spec.title;
    }
    box.innerHTML = "<b style='color:#facc15;'>" + spec.title + "</b>";

    spec.fields.forEach(f => {
      const [label, key, tipe, opts] = f;
      const wrap = document.createElement("label");
      wrap.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
      wrap.innerHTML = "<span>" + label + "</span>";

      const simpan = val => {
        d[key] = tipe === "number" ? (parseFloat(val) || 0) : val;
        if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
        if (card) {
          const desc = card.querySelector(".nl-desc");
          if (desc) desc.textContent = Object.keys(d).map(k => k + ": " + d[k]).slice(0, 2).join(" | ");
        }
      };

      if (tipe === "sel") {
        const s = document.createElement("select");
        s.style.margin = "0";
        opts.forEach(o => {
          const op = document.createElement("option");
          op.value = o[0]; op.textContent = o[1];
          if (String(d[key]) === String(o[0])) op.selected = true;
          s.appendChild(op);
        });
        s.onchange = ev => simpan(ev.target.value);
        wrap.appendChild(s);
      } else {
        const inp = document.createElement("input");
        inp.type = tipe === "number" ? "number" : (tipe === "color" ? "color" : "text");
        inp.step = "0.1";
        inp.value = d[key] !== undefined ? d[key] : "";
        inp.style.margin = "0";
        inp.oninput = ev => simpan(ev.target.value);
        wrap.appendChild(inp);

        if (tipe === "target" || tipe === "ui") {
          const list = tipe === "target" ? daftarTarget : daftarUI;
          if (list.length > 0) {
            const pick = document.createElement("select");
            pick.style.cssText = "margin:2px 0 0 0;padding:2px 4px;font-size:10px;background:#1e293b;color:#38bdf8;";
            pick.innerHTML = "<option value=''>-- Pilih Cepat dari Plot --</option>" + list.map(nm => "<option value='" + nm + "'>" + nm + "</option>").join("");
            pick.onchange = ev => { if (ev.target.value) { inp.value = ev.target.value; simpan(ev.target.value); } };
            wrap.appendChild(pick);
          }
        }
      }
      box.appendChild(wrap);
    });
  }

  // Jalankan setiap kali kartu node di kanvas diklik (baik header maupun badan kartu)
  document.addEventListener("click", e => {
    const card = e.target.closest(".nl-card");
    if (!card || e.target.closest("[data-del-nd]")) return;
    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    const nd = g && g.nodes.find(n => n.id === card.dataset.nodeId);
    if (nd) setTimeout(() => isiFormInspectorUniversal(nd, card), 10);
  }, true);
})();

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
