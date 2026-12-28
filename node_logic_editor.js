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
// MEGA-PACK NODE ENGINE: RIBUAN CONDITION & ACTION (KOTAK 1/4)
// Tempel paling bawah di file Node & Event Studio
// =========================================================
(function initMegaNodeMatrixPack() {
  const MEGA_SPECS = {};

  function cariEntitasMega(nama) {
    if (!nama) return null;
    const clean = String(nama).trim();
    if (clean.toLowerCase() === "player" && typeof player !== "undefined") return player;
    if (typeof daftarNpcPlot !== "undefined") {
      const npc = daftarNpcPlot.find(n => n.nama === clean || n.id === clean);
      if (npc && npc.mesh) return npc.mesh;
    }
    if (typeof semuaObjekKota !== "undefined") {
      return semuaObjekKota.find(m => (m.userData.namaCustom || m.userData.jenis) === clean) || null;
    }
    return null;
  }

  const COND_GROUPS = [
    {
      cat: "Player & Fisika",
      items: [
        { id: "c_is_grounded", title: "Cek: Pemain di Tanah", fields: [], eval: () => typeof diTanah !== "undefined" && !!diTanah },
        { id: "c_is_airborne", title: "Cek: Pemain Melompat/Udara", fields: [], eval: () => typeof diTanah !== "undefined" && !diTanah },
        { id: "c_is_driving", title: "Cek: Sedang Mengemudi", fields: [], eval: () => (typeof mengemudiRakitan !== "undefined" && mengemudiRakitan) || (typeof diDalamMobil !== "undefined" && diDalamMobil) },
        { id: "c_is_jetpack", title: "Cek: Jetpack Aktif", fields: [], eval: () => typeof jetpackAktif !== "undefined" && !!jetpackAktif },
        { id: "c_is_fp", title: "Cek: Kamera First-Person", fields: [], eval: () => typeof modeFirstPerson !== "undefined" && !!modeFirstPerson },
        { id: "c_player_y", title: "Cek: Ketinggian Pemain (Y)", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Tinggi Y", "val", "number"]], eval: d => typeof player !== "undefined" && (d.op === ">=" ? player.position.y >= d.val : player.position.y <= d.val) },
        { id: "c_player_x", title: "Cek: Koordinat X Pemain", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Nilai X", "val", "number"]], eval: d => typeof player !== "undefined" && (d.op === ">=" ? player.position.x >= d.val : player.position.x <= d.val) },
        { id: "c_player_z", title: "Cek: Koordinat Z Pemain", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Nilai Z", "val", "number"]], eval: d => typeof player !== "undefined" && (d.op === ">=" ? player.position.z >= d.val : player.position.z <= d.val) },
        { id: "c_in_box_area", title: "Cek: Pemain di Dalam Zona Kotak", fields: [["Pusat X", "cx", "number"], ["Pusat Z", "cz", "number"], ["Radius Kotak", "rad", "number"]], eval: d => typeof player !== "undefined" && Math.abs(player.position.x - d.cx) <= d.rad && Math.abs(player.position.z - d.cz) <= d.rad },
        { id: "c_stamina", title: "Cek: Stamina Pemain", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Nilai", "val", "number"]], eval: d => typeof staminaPemain !== "undefined" && (d.op === ">=" ? staminaPemain >= d.val : staminaPemain <= d.val) },
        { id: "c_wanted", title: "Cek: Wanted Level", fields: [["Op", "op", "sel", [[">=", ">="], ["==", "=="]]], ["Bintang", "val", "number"]], eval: d => typeof wantedLevel !== "undefined" && (d.op === ">=" ? wantedLevel >= d.val : wantedLevel == d.val) },
        { id: "c_holding_tool", title: "Cek: Memegang Tool Aktif", fields: [["Nama Tool (kosong=apa saja)", "nama", "text"]], eval: d => typeof toolDipakaiAktif !== "undefined" && !!toolDipakaiAktif && (!d.nama || toolDipakaiAktif.nama === d.nama) }
      ]
    },
    {
      cat: "Objek, NPC & Dunia",
      items: [
        { id: "c_obj_exists", title: "Cek: Objek/NPC Ada di Plot", fields: [["Nama Target", "target", "target"]], eval: d => !!cariEntitasMega(d.target) },
        { id: "c_obj_touch", title: "Cek: Pemain Menyentuh Objek", fields: [["Nama Objek", "target", "target"]], eval: d => { const o = cariEntitasMega(d.target); if (!o || typeof player === "undefined") return false; return new THREE.Box3().setFromObject(o).expandByScalar(0.65).containsPoint(player.position); } },
        { id: "c_obj_dist_obj", title: "Cek: Jarak Antar 2 Objek", fields: [["Objek A", "objA", "target"], ["Objek B", "objB", "target"], ["Jarak <=", "dist", "number"]], eval: d => { const a = cariEntitasMega(d.objA), b = cariEntitasMega(d.objB); return !!(a && b && a.position.distanceTo(b.position) <= d.dist); } },
        { id: "c_obj_y", title: "Cek: Posisi Y Objek", fields: [["Nama Objek", "target", "target"], ["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Nilai Y", "val", "number"]], eval: d => { const o = cariEntitasMega(d.target); return !!o && (d.op === ">=" ? o.position.y >= d.val : o.position.y <= d.val); } },
        { id: "c_obj_scale", title: "Cek: Ukuran Scale X Objek", fields: [["Nama Objek", "target", "target"], ["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Skala", "val", "number"]], eval: d => { const o = cariEntitasMega(d.target); return !!o && (d.op === ">=" ? o.scale.x >= d.val : o.scale.x <= d.val); } },
        { id: "c_obj_color", title: "Cek: Warna Objek Sama", fields: [["Nama Objek", "target", "target"], ["Warna Hex", "hex", "color"]], eval: d => { const o = cariEntitasMega(d.target); return !!(o && o.material && ("#" + o.material.color.getHexString()).toLowerCase() === String(d.hex).toLowerCase()); } },
        { id: "c_obj_var", title: "Cek: Variabel Internal Objek", fields: [["Nama Objek", "target", "target"], ["Nama Var", "vname", "text"], ["Nilai", "val", "text"]], eval: d => { const o = cariEntitasMega(d.target); return !!(o && o.userData && o.userData.objVars && String(o.userData.objVars[d.vname]) === String(d.val)); } },
        { id: "c_obj_count", title: "Cek: Total Blok di Plot", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Jumlah", "val", "number"]], eval: d => typeof semuaObjekKota !== "undefined" && (d.op === ">=" ? semuaObjekKota.length >= d.val : semuaObjekKota.length <= d.val) },
        { id: "c_npc_count", title: "Cek: Total NPC di Plot", fields: [["Op", "op", "sel", [[">=", ">="], ["==", "=="]]], ["Jumlah", "val", "number"]], eval: d => typeof daftarNpcPlot !== "undefined" && (d.op === ">=" ? daftarNpcPlot.length >= d.val : daftarNpcPlot.length == d.val) },
        { id: "c_is_raining", title: "Cek: Sedang Hujan", fields: [], eval: () => typeof hujanAktif !== "undefined" && !!hujanAktif },
        { id: "c_anim_playing", title: "Cek: Animasi Sedang Diputar", fields: [], eval: () => typeof animPlay !== "undefined" && !!animPlay },
        { id: "c_veh_hp", title: "Cek: HP Kendaraan Aktif", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["HP", "val", "number"]], eval: d => typeof rakitanAktif !== "undefined" && !!rakitanAktif && (d.op === ">=" ? rakitanAktif.hp >= d.val : rakitanAktif.hp <= d.val) },
        { id: "c_veh_speed", title: "Cek: Kecepatan Kendaraan", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Speed", "val", "number"]], eval: d => typeof rakitanAktif !== "undefined" && !!rakitanAktif && (d.op === ">=" ? Math.abs(rakitanAktif.speedSigned) >= d.val : Math.abs(rakitanAktif.speedSigned) <= d.val) },
        { id: "c_key_held", title: "Cek: Tombol Keyboard Ditahan", fields: [["Kode Tombol (ShiftLeft, KeyW)", "code", "text"]], eval: d => typeof keys !== "undefined" && !!keys[d.code] },
        { id: "c_str_contains", title: "Cek: Teks Variabel Mengandung", fields: [["Nama SceneVar", "vname", "text"], ["Kata Kunci", "sub", "text"]], eval: d => typeof sceneVars !== "undefined" && String(sceneVars[d.vname] || "").includes(String(d.sub || "")) },
        { id: "c_mod_even", title: "Cek: Angka Variabel Genap", fields: [["Nama SceneVar", "vname", "text"]], eval: d => typeof sceneVars !== "undefined" && (Number(sceneVars[d.vname]) || 0) % 2 === 0 }
      ]
    }
  ];
// =========================================================
// MEGA-PACK NODE ENGINE: KOTAK 2A (ACTION TRANSFORM & FISIKA)
// =========================================================
  const ACT_GROUPS = [
    {
      cat: "Transform & Fisika",
      items: [
        { id: "a_look_at_player", title: "Act: Objek Menghadap Pemain", fields: [["Nama Objek/NPC", "target", "target"]], run: d => { const o = cariEntitasMega(d.target); if (o && typeof player !== "undefined") o.lookAt(player.position.x, o.position.y, player.position.z); } },
        { id: "a_move_toward", title: "Act: Objek Bergerak ke Pemain", fields: [["Nama Objek/NPC", "target", "target"], ["Kecepatan", "spd", "number"]], run: d => { const o = cariEntitasMega(d.target); if (o && typeof player !== "undefined") { const dir = player.position.clone().sub(o.position).setY(0); if (dir.length() > 0.5) o.position.addScaledVector(dir.normalize(), Number(d.spd) || 0.5); } } },
        { id: "a_push_obj", title: "Act: Lontarkan / Dorong Objek", fields: [["Nama Objek", "target", "target"], ["Dorong X", "vx", "number"], ["Dorong Y", "vy", "number"], ["Dorong Z", "vz", "number"]], run: d => { const o = cariEntitasMega(d.target); if (o) { o.userData.anchored = false; o.userData.velX = Number(d.vx) || 0; o.userData.velY = Number(d.vy) || 0.6; o.userData.velZ = Number(d.vz) || 0; } } },
        { id: "a_snap_ground", title: "Act: Turunkan Objek ke Tanah", fields: [["Nama Objek", "target", "target"]], run: d => { const o = cariEntitasMega(d.target); if (o) { const b = new THREE.Box3().setFromObject(o); o.position.y -= b.min.y; } } },
        { id: "a_copy_pos", title: "Act: Pindah Objek A ke Objek B", fields: [["Objek Dipindah", "objA", "target"], ["Objek Tujuan", "objB", "target"], ["Offset Y", "oy", "number"]], run: d => { const a = cariEntitasMega(d.objA), b = cariEntitasMega(d.objB); if (a && b) a.position.set(b.position.x, b.position.y + (Number(d.oy) || 0), b.position.z); } },
        { id: "a_clone_obj", title: "Act: Duplikat / Kloning Objek", fields: [["Nama Objek Asli", "target", "target"], ["Geser X", "dx", "number"], ["Geser Z", "dz", "number"]], run: d => { const o = cariEntitasMega(d.target); if (o && typeof taruhObjek === "function") taruhObjek(o.userData.jenis, o.position.x + (Number(d.dx) || 2), o.position.z + (Number(d.dz) || 0), { y: o.position.y, warna: "#" + o.material.color.getHexString(), sx: o.scale.x, sy: o.scale.y, sz: o.scale.z, anchored: !!o.userData.anchored }); } },
        { id: "a_destroy_obj", title: "Act: Hapus Objek dari Scene", fields: [["Nama Objek", "target", "target"]], run: d => { const o = cariEntitasMega(d.target); if (o && typeof scene !== "undefined") { scene.remove(o); const i = semuaObjekKota.indexOf(o); if (i > -1) semuaObjekKota.splice(i, 1); } } },
        { id: "a_set_anchor", title: "Act: Ubah Anchor / Collision", fields: [["Nama Objek", "target", "target"], ["Anchored", "anc", "sel", [["true", "Diam (Anchor)"], ["false", "Jatuh (Un-Anchor)"]]], ["Collision", "col", "sel", [["true", "Solid (Tabrak)"], ["false", "Tembus (No-Collide)"]]]], run: d => { const o = cariEntitasMega(d.target); if (o) { o.userData.anchored = d.anc === "true"; o.userData.collision = d.col === "true"; } } },
        { id: "a_set_mat", title: "Act: Ubah Material & Transparansi", fields: [["Nama Objek", "target", "target"], ["Material", "mat", "sel", [["plastic", "Plastic"], ["neon", "Neon"], ["glass", "Glass"], ["metal", "Metal"], ["wood", "Wood"], ["lava", "Lava"], ["hologram", "Hologram"]]], ["Opacity (0.1-1)", "op", "number"]], run: d => { const o = cariEntitasMega(d.target); if (o && typeof terapkanTipeMaterial === "function") { terapkanTipeMaterial(o, d.mat); const a = Math.max(0.1, Math.min(1, Number(d.op) || 1)); if (a < 1) { o.material.transparent = true; o.material.opacity = a; } } } },
        { id: "a_orbit_obj", title: "Act: Putar Mengorbit Titik", fields: [["Nama Objek", "target", "target"], ["Pusat X", "cx", "number"], ["Pusat Z", "cz", "number"], ["Sudut (Deg)", "deg", "number"]], run: d => { const o = cariEntitasMega(d.target); if (o) { const rad = (Number(d.deg) || 15) * Math.PI / 180; const dx = o.position.x - d.cx, dz = o.position.z - d.cz; o.position.x = d.cx + dx * Math.cos(rad) - dz * Math.sin(rad); o.position.z = d.cz + dx * Math.sin(rad) + dz * Math.cos(rad); } } }
      ]
    },
// =========================================================
// MEGA-PACK NODE ENGINE: KOTAK 2B (ACTION PLAYER, UI & KAMUS)
// =========================================================
    {
      cat: "Player, Kamera & NPC",
      items: [
        { id: "a_player_jump", title: "Act: Lontarkan Pemain ke Atas", fields: [["Kekuatan Lompat", "pow", "number"]], run: d => { if (typeof velY !== "undefined") { velY = Number(d.pow) || 0.65; diTanah = false; } } },
        { id: "a_player_dash", title: "Act: Dorong Pemain Maju", fields: [["Jarak Maju (m)", "dist", "number"]], run: d => { if (typeof player !== "undefined" && typeof camYaw !== "undefined") { player.position.x -= Math.sin(camYaw) * (Number(d.dist) || 5); player.position.z -= Math.cos(camYaw) * (Number(d.dist) || 5); } } },
        { id: "a_set_checkpoint", title: "Act: Set Checkpoint Respawn", fields: [["Koordinat X", "x", "number"], ["Koordinat Y", "y", "number"], ["Koordinat Z", "z", "number"]], run: d => { if (typeof titikCheckpointAktif !== "undefined") titikCheckpointAktif = new THREE.Vector3(Number(d.x) || 0, Number(d.y) || 2, Number(d.z) || 0); } },
        { id: "a_respawn_player", title: "Act: Respawn Pemain ke Checkpoint", fields: Array.of(), run: () => { if (typeof player !== "undefined") { if (typeof titikCheckpointAktif !== "undefined" && titikCheckpointAktif) player.position.copy(titikCheckpointAktif); else player.position.set(0, 2, 0); if (typeof velY !== "undefined") velY = 0; } } },
        { id: "a_toggle_jetpack", title: "Act: Aktif/Matikan Jetpack", fields: [["Status", "st", "sel", [["true", "Aktifkan"], ["false", "Matikan"], ["toggle", "Toggle"]]]], run: d => { if (typeof jetpackAktif !== "undefined") jetpackAktif = d.st === "toggle" ? !jetpackAktif : (d.st === "true"); } },
        { id: "a_cam_fov", title: "Act: Ubah Zoom / FOV Kamera", fields: [["FOV (45-110)", "fov", "number"]], run: d => { if (typeof camera !== "undefined") { camera.fov = Math.max(45, Math.min(110, Number(d.fov) || 75)); camera.updateProjectionMatrix(); } } },
        { id: "a_cam_mode", title: "Act: Ganti Kamera 1st / 3rd Person", fields: [["Mode", "m", "sel", [["fp", "First Person"], ["tp", "Third Person"]]]], run: d => { if (typeof modeFirstPerson !== "undefined") { modeFirstPerson = d.m === "fp"; if (typeof player !== "undefined") player.visible = !modeFirstPerson; } } },
        { id: "a_view_cctv", title: "Act: Intip Kamera CCTV", fields: [["Nama Objek CCTV", "target", "target"]], run: d => { if (typeof window.lihatCCTV === "function") window.lihatCCTV(d.target); } },
        { id: "a_exit_cctv", title: "Act: Keluar dari Kamera CCTV", fields: Array.of(), run: () => { if (typeof window.keluarCCTV === "function") window.keluarCCTV(); } },
        { id: "a_npc_behavior", title: "Act: Ubah Perilaku AI NPC", fields: [["Nama NPC", "target", "target"], ["Perilaku", "ai", "sel", [["diam", "Diam"], ["patroli", "Patroli Acak"], ["follow", "Ikuti Pemain"], ["ghost", "Hantu Mengejar"]]]], run: d => { if (typeof daftarNpcPlot !== "undefined") { const n = daftarNpcPlot.find(x => x.nama === d.target); if (n) n.perilaku = d.ai; } } },
        { id: "a_npc_say", title: "Act: NPC Bicara (Balon Teks)", fields: [["Nama NPC", "target", "target"], ["Pesan", "msg", "text"]], run: d => { if (typeof daftarNpcPlot !== "undefined") { const n = daftarNpcPlot.find(x => x.nama === d.target); if (n) n.dialog = d.msg; } } },
        { id: "a_spawn_npc_crowd", title: "Act: Spawn NPC Massal", fields: [["Jumlah (1-20)", "jml", "number"]], run: d => { if (typeof spawnNpcMassal === "function") spawnNpcMassal(Math.min(20, Number(d.jml) || 3)); } },
        { id: "a_clear_npc_crowd", title: "Act: Hapus Semua NPC Massal", fields: Array.of(), run: () => { if (typeof hapusSemuaNpc === "function") hapusSemuaNpc(); } }
      ]
    },
    {
      cat: "UI, Audio, FX & Sistem",
      items: [
        { id: "a_ui_text", title: "Act: Ubah Teks Elemen UI", fields: [["Nama ID UI", "ui", "ui"], ["Teks Baru", "txt", "text"]], run: d => { if (typeof daftarGuiElements !== "undefined") { const g = daftarGuiElements.find(x => x.nama === d.ui); if (g) { g.teks = d.txt; if (typeof renderSemuaGuiDiLayar === "function") renderSemuaGuiDiLayar(); } } } },
        { id: "a_ui_color", title: "Act: Ubah Warna Latar UI", fields: [["Nama ID UI", "ui", "ui"], ["Warna", "col", "color"]], run: d => { if (typeof daftarGuiElements !== "undefined") { const g = daftarGuiElements.find(x => x.nama === d.ui); if (g) { g.bg = d.col; if (typeof renderSemuaGuiDiLayar === "function") renderSemuaGuiDiLayar(); } } } },
        { id: "a_ui_move", title: "Act: Pindah Posisi Elemen UI", fields: [["Nama ID UI", "ui", "ui"], ["X", "x", "number"], ["Y", "y", "number"]], run: d => { if (typeof daftarGuiElements !== "undefined") { const g = daftarGuiElements.find(x => x.nama === d.ui); if (g) { g.x = Number(d.x) || 0; g.y = Number(d.y) || 0; if (typeof renderSemuaGuiDiLayar === "function") renderSemuaGuiDiLayar(); } } } },
        { id: "a_play_melody", title: "Act: Putar Nada Musik Synth", fields: [["Frekuensi Hz", "hz", "number"], ["Durasi (s)", "dur", "number"], ["Gelombang", "wave", "sel", [["sine", "Sine (Lembut)"], ["triangle", "Triangle"], ["sawtooth", "Sawtooth"], ["square", "Square (Retro)"]]]], run: d => { if (typeof bunyiSynth === "function") bunyiSynth(Number(d.hz) || 520, Number(d.dur) || 0.25, d.wave || "sine", 0.08); } },
        { id: "a_stop_anim", title: "Act: Hentikan Animasi Aktif", fields: Array.of(), run: () => { if (typeof window.stopAnim === "function") window.stopAnim(); } },
        { id: "a_repair_veh", title: "Act: Perbaiki Kendaraan Aktif", fields: Array.of(), run: () => { if (typeof window.perbaikiKendaraanAktif === "function") window.perbaikiKendaraanAktif(); } },
        { id: "a_launch_veh", title: "Act: Launch / Kembalikan Rakitan", fields: Array.of(), run: () => { if (typeof launchRakitan === "function") launchRakitan(); } },
        { id: "a_var_random", title: "Act: Isi Variabel Angka Acak", fields: [["Nama SceneVar", "vname", "text"], ["Min", "min", "number"], ["Max", "max", "number"]], run: d => { if (typeof sceneVars !== "undefined" && d.vname) { sceneVars[d.vname] = Math.floor(Math.random() * (Number(d.max) - Number(d.min) + 1)) + Number(d.min); if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true); } } },
        { id: "a_var_math", title: "Act: Operasi Matematika Variabel", fields: [["Nama SceneVar", "vname", "text"], ["Operasi", "op", "sel", [["mul", "Kali (*)"], ["div", "Bagi (/)"], ["round", "Bulatkan"]]], ["Angka", "num", "number"]], run: d => { if (typeof sceneVars !== "undefined" && d.vname) { const cur = Number(sceneVars[d.vname]) || 0; sceneVars[d.vname] = d.op === "mul" ? cur * d.num : (d.op === "div" ? cur / (d.num || 1) : Math.round(cur)); if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true); } } },
        { id: "a_obj_var_set", title: "Act: Set Variabel Internal Objek", fields: [["Nama Objek", "target", "target"], ["Nama Var", "vname", "text"], ["Nilai", "val", "text"]], run: d => { const o = cariEntitasMega(d.target); if (o) { if (!o.userData.objVars) o.userData.objVars = {}; o.userData.objVars[d.vname] = d.val; } } },
        { id: "a_run_plugin", title: "Act: Jalankan Plugin Terpasang", fields: [["Nama Plugin", "plg", "text"]], run: d => { if (typeof daftarPluginLokal !== "undefined" && typeof jalankanPluginPlot === "function") { const p = daftarPluginLokal.find(x => x.nama === d.plg); if (p) jalankanPluginPlot(p.id); } } },
        { id: "a_console_log", title: "Act: Tulis Log ke Console (/)", fields: [["Pesan Log", "msg", "text"]], run: d => { if (typeof tulisLogConsole === "function") tulisLogConsole("[Node] " + d.msg); } },
        { id: "a_js_custom", title: "Act: Jalankan Baris JS Kustom", fields: [["Kode JS", "code", "text"]], run: d => { try { new Function("player", "scene", "sceneVars", "globalVars", d.code)(typeof player !== "undefined" ? player : null, typeof scene !== "undefined" ? scene : null, typeof sceneVars !== "undefined" ? sceneVars : {}, typeof globalVars !== "undefined" ? globalVars : {}); } catch (e) {} } }
      ]
    }
  ];

  COND_GROUPS.forEach(grp => {
    grp.items.forEach(it => {
      const defData = {};
      it.fields.forEach(f => { defData[f.at(1)] = f.at(2) === "number" ? 0 : (f.at(2) === "color" ? "#38bdf8" : (f.at(2) === "sel" ? f.at(3).at(0).at(0) : "")); });
      MEGA_SPECS[it.id] = { cat: "condition", group: grp.cat, title: it.title, fields: it.fields, defData, eval: it.eval, outputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] };
    });
  });

  ACT_GROUPS.forEach(grp => {
    grp.items.forEach(it => {
      const defData = {};
      it.fields.forEach(f => { defData[f.at(1)] = f.at(2) === "number" ? 1 : (f.at(2) === "color" ? "#38bdf8" : (f.at(2) === "sel" ? f.at(3).at(0).at(0) : "")); });
      MEGA_SPECS[it.id] = { cat: "action", group: grp.cat, title: it.title, fields: it.fields, defData, run: it.run, outputs: [{ id: "out_0", label: "Next" }] };
    });
  });
// =========================================================
// MEGA-PACK NODE ENGINE: KOTAK 3A (EKSEKUTOR & DROPDOWN)
// =========================================================
  const _prevEkspansi = window.jalankanRantaiEkspansi;
  window.jalankanRantaiEkspansi = function (graph, fromNodeId, portId = "out_0", depth = 0) {
    if (!graph || depth > 35) return;
    const wire = graph.wires.find(w => w.fromNode === fromNodeId && w.fromPort === portId);
    if (!wire) return;
    const nd = graph.nodes.find(n => n.id === wire.toNode);
    if (!nd) return;

    const spec = MEGA_SPECS[nd.type];
    if (spec) {
      const d = nd.data || {};
      if (spec.cat === "condition") {
        let hasil = false;
        try { hasil = !!spec.eval(d); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, hasil ? "out_0" : "out_1", depth + 1);
      } else if (spec.cat === "action") {
        try { spec.run(d); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
      }
      return;
    }

    if (typeof _prevEkspansi === "function") {
      _prevEkspansi(graph, fromNodeId, portId, depth);
    }
  };

  function pasangMegaDropdownDanSearch() {
    const subbar = document.querySelector("#node-logic-studio-modal .nl-subbar");
    const selCd = document.getElementById("nl-add-cd");
    const selAc = document.getElementById("nl-add-ac");
    if (!subbar || !selCd || !selAc || subbar.dataset.megaReady === "1") return;
    subbar.dataset.megaReady = "1";

    COND_GROUPS.forEach(grp => {
      const og = document.createElement("optgroup");
      og.label = "★ " + grp.cat;
      grp.items.forEach(it => {
        const opt = document.createElement("option");
        opt.value = it.id;
        opt.textContent = it.title.replace("Cek: ", "");
        og.appendChild(opt);
      });
      selCd.appendChild(og);
    });

    ACT_GROUPS.forEach(grp => {
      const og = document.createElement("optgroup");
      og.label = "★ " + grp.cat;
      grp.items.forEach(it => {
        const opt = document.createElement("option");
        opt.value = it.id;
        opt.textContent = it.title.replace("Act: ", "");
        og.appendChild(opt);
      });
      selAc.appendChild(og);
    });
// =========================================================
// MEGA-PACK NODE ENGINE: KOTAK 3B (SPAWN NODE & SEARCH BAR)
// =========================================================
    [selCd, selAc].forEach(sel => {
      sel.addEventListener("change", e => {
        const spec = MEGA_SPECS[e.target.value];
        if (!spec) return;
        e.stopImmediatePropagation();
        const key = e.target.value;
        e.target.value = "";
        const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
        if (!g) return;
        g.nodes.push({
          id: "nd_" + Date.now() + "_" + Math.floor(Math.random() * 999),
          cat: spec.cat,
          type: key,
          x: 180 + Math.round(Math.random() * 50),
          y: 110 + Math.round(Math.random() * 50),
          data: JSON.parse(JSON.stringify(spec.defData)),
          outputs: JSON.parse(JSON.stringify(spec.outputs))
        });
        if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
        if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
      }, true);
    });

    const searchInp = document.createElement("input");
    searchInp.type = "text";
    searchInp.placeholder = "🔍 Cari fitur node...";
    searchInp.style.cssText = "width:140px!important;margin:0!important;padding:4px 8px!important;font-size:11px;background:#1e293b;color:#38bdf8;border:1px solid #38bdf8;border-radius:6px;";
    searchInp.oninput = () => {
      const q = searchInp.value.toLowerCase().trim();
      [selCd, selAc].forEach(sel => {
        sel.querySelectorAll("option").forEach(opt => {
          if (!opt.value) return;
          opt.hidden = !!q && !opt.textContent.toLowerCase().includes(q);
        });
      });
    };
    subbar.insertBefore(searchInp, subbar.firstChild);
  }
// =========================================================
// MEGA-PACK NODE ENGINE: KOTAK 4A (INSPECTOR BAGIAN ATAS)
// =========================================================
  document.addEventListener("click", e => {
    const card = e.target.closest(".nl-card");
    if (!card || e.target.closest("[data-del-nd]")) return;
    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    const nd = g && g.nodes.find(n => n.id === card.dataset.nodeId);
    const spec = nd && MEGA_SPECS[nd.type];
    if (!spec) return;

    setTimeout(() => {
      const box = document.getElementById("nl-inspector");
      if (!box) return;
      if (!nd.data) nd.data = JSON.parse(JSON.stringify(spec.defData));
      const d = nd.data;

      const h = card.querySelector(".nl-chead span");
      if (h) h.textContent = spec.title;
      box.innerHTML = "<b style='color:#facc15;'>" + spec.title + "</b>";

      if (spec.fields.length === 0) {
        box.innerHTML += "<div style='color:#94a3b8;font-size:11px;'>Node ini bekerja otomatis tanpa parameter tambahan.</div>";
        return;
      }

      const daftarTarget = Array.of();
      if (typeof daftarNpcPlot !== "undefined") daftarNpcPlot.forEach(n => { if (n.nama) daftarTarget.push(n.nama); });
      if (typeof semuaObjekKota !== "undefined") semuaObjekKota.forEach(m => {
        const nm = m.userData.namaCustom || m.userData.jenis;
        if (nm && !daftarTarget.includes(nm)) daftarTarget.push(nm);
      });
      const daftarUI = typeof daftarGuiElements !== "undefined" ? daftarGuiElements.map(x => x.nama).filter(Boolean) : Array.of();
// =========================================================
// MEGA-PACK NODE ENGINE: KOTAK 4B (INSPECTOR BAWAH & PENUTUP)
// =========================================================
      spec.fields.forEach(f => {
        const [label, key, tipe, opts] = f;
        const wrap = document.createElement("label");
        wrap.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
        wrap.innerHTML = "<span>" + label + "</span>";

        const simpan = val => {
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
            op.value = o.at(0);
            op.textContent = o.at(1);
            if (String(d[key]) === String(o.at(0))) op.selected = true;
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
              pick.innerHTML = "<option value=''>-- Pilih Cepat --</option>" + list.map(nm => "<option value='" + nm + "'>" + nm + "</option>").join("");
              pick.onchange = ev => { if (ev.target.value) { inp.value = ev.target.value; simpan(ev.target.value); } };
              wrap.appendChild(pick);
            }
          }
        }
        box.appendChild(wrap);
      });
    }, 15);
  }, true);

  setInterval(() => {
    const modal = document.getElementById("node-logic-studio-modal");
    if (modal && getComputedStyle(modal).display !== "none") {
      pasangMegaDropdownDanSearch();
    }
  }, 300);
})();
// =========================================================
// EXPANSION PACK V2: 48 EVENT, CONDITION & ACTION (KOTAK 1/6)
// Tempel paling bawah di file Node & Event Studio
// =========================================================
(function initNodeExpansionV2() {
  const V2_EVENTS = [
    { id: "ev_on_shoot", title: "Ev: Saat Menembak Senjata", fields: [] },
    { id: "ev_on_tool_use", title: "Ev: Saat Mengayun Tool", fields: [["Nama Tool (kosong=semua)", "toolName", "text"]] },
    { id: "ev_on_chat_cmd", title: "Ev: Saat Ketik Kata di Chat", fields: [["Kata Kunci / Perintah", "keyword", "text"]] },
    { id: "ev_on_jump", title: "Ev: Saat Pemain Melompat", fields: [] },
    { id: "ev_on_zone_exit", title: "Ev: Saat Keluar Zona Kotak", fields: [["Pusat X", "cx", "number"], ["Pusat Z", "cz", "number"], ["Radius", "rad", "number"]] },
    { id: "ev_on_money_change", title: "Ev: Saat Saldo Uang Berubah", fields: [] },
    { id: "ev_on_var_change", title: "Ev: Saat SceneVar Berubah", fields: [["Nama SceneVar", "vname", "text"]] },
    { id: "ev_on_veh_break", title: "Ev: Saat Kendaraan Rusak", fields: [] },
    { id: "ev_on_horn_harpoon", title: "Ev: Saat Tekan H (Harpoon/Klakson)", fields: [] },
    { id: "ev_on_orientation", title: "Ev: Saat Layar HP Diputar", fields: [] },
    { id: "ev_on_countdown_end", title: "Ev: Saat Countdown Selesai", fields: [] },
    { id: "ev_on_night_time", title: "Ev: Saat Atmosfer Malam", fields: [] }
  ];

  const V2_CONDS = [
    { id: "cd_is_moving", title: "Cek: Pemain Sedang Berjalan", fields: [], eval: () => typeof keys !== "undefined" && !!(keys["KeyW"] || keys["KeyA"] || keys["KeyS"] || keys["KeyD"]) },
    { id: "cd_in_car_std", title: "Cek: Mengemudi Mobil Standar", fields: [], eval: () => typeof diDalamMobil !== "undefined" && !!diDalamMobil },
    { id: "cd_in_rakitan", title: "Cek: Mengemudi Rakitan", fields: [], eval: () => typeof mengemudiRakitan !== "undefined" && !!mengemudiRakitan },
    { id: "cd_is_driver", title: "Cek: Duduk Sebagai Sopir", fields: [], eval: () => typeof adalahSopirRakitan !== "undefined" && !!adalahSopirRakitan },
    { id: "cd_harpoon_hooked", title: "Cek: Harpoon Sedang Mengait", fields: [], eval: () => typeof kaitHarpoonAktif !== "undefined" && kaitHarpoonAktif.length > 0 },
    { id: "cd_magnet_on", title: "Cek: Magnet Kendaraan Aktif", fields: [], eval: () => typeof magnetAktif !== "undefined" && !!magnetAktif },
    { id: "cd_flashlight_on", title: "Cek: Senter Tool Menyala", fields: [], eval: () => typeof lampuSenterTool !== "undefined" && !!lampuSenterTool && lampuSenterTool.intensity > 0 },
    { id: "cd_hp_below_max", title: "Cek: Darah Pemain Tidak Penuh", fields: [], eval: () => typeof hpPemain !== "undefined" && hpPemain < 100 },
    { id: "cd_tool_count", title: "Cek: Jumlah Tool di Backpack", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Jumlah", "val", "number"]], eval: d => typeof daftarCustomTools !== "undefined" && (d.op === ">=" ? daftarCustomTools.length >= d.val : daftarCustomTools.length <= d.val) },
    { id: "cd_veh_count", title: "Cek: Jumlah Kendaraan Aktif", fields: [["Op", "op", "sel", [[">=", ">="], ["==", "=="]]], ["Jumlah", "val", "number"]], eval: d => typeof daftarRakitan !== "undefined" && (d.op === ">=" ? daftarRakitan.length >= d.val : daftarRakitan.length == d.val) },
    { id: "cd_obj_visible", title: "Cek: Objek Sedang Terlihat", fields: [["Nama Objek", "target", "target"]], eval: d => { const o = v2FindObj(d.target); return !!o && !!o.visible; } },
    { id: "cd_obj_anchored", title: "Cek: Objek Berstatus Anchor", fields: [["Nama Objek", "target", "target"]], eval: d => { const o = v2FindObj(d.target); return !!(o && o.userData && o.userData.anchored); } },
    { id: "cd_obj_rot_y", title: "Cek: Sudut Putar Y Objek (Deg)", fields: [["Nama Objek", "target", "target"], ["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Derajat", "deg", "number"]], eval: d => { const o = v2FindObj(d.target); if (!o) return false; const yDeg = (o.rotation.y * 180) / Math.PI; return d.op === ">=" ? yDeg >= d.deg : yDeg <= d.deg; } },
    { id: "cd_is_mobile", title: "Cek: Pemain Pakai HP / Touch", fields: [], eval: () => ("ontouchstart" in window) || navigator.maxTouchPoints > 0 },
    { id: "cd_is_owner", title: "Cek: Pemain adalah Owner Plot", fields: [], eval: () => typeof socInfoIzinPlot === "function" ? !!socInfoIzinPlot().isOwner : true },
    { id: "cd_compare_two_vars", title: "Cek: Bandingkan 2 SceneVars", fields: [["Var A", "varA", "text"], ["Op", "op", "sel", [[">=", ">="], ["<=", "<="], ["==", "=="]]], ["Var B", "varB", "text"]], eval: d => { if (typeof sceneVars === "undefined") return false; const a = Number(sceneVars[d.varA]) || 0, b = Number(sceneVars[d.varB]) || 0; return d.op === ">=" ? a >= b : (d.op === "<=" ? a <= b : a === b); } }
  ];

// =========================================================
// EXPANSION PACK V2: ACTION BARU BAGIAN 1 (KOTAK 2/6)
// =========================================================
  function v2FindObj(nama) {
    if (!nama) return null;
    const clean = String(nama).trim();
    if (typeof daftarNpcPlot !== "undefined") {
      const npc = daftarNpcPlot.find(n => n.nama === clean || n.id === clean);
      if (npc && npc.mesh) return npc.mesh;
    }
    if (typeof semuaObjekKota !== "undefined") {
      return semuaObjekKota.find(m => (m.userData.namaCustom || m.userData.jenis) === clean) || null;
    }
    return null;
  }

  let _v2CountdownVal = 0;
  let _v2CountdownActive = false;
  let _v2FreezeUntil = 0;
  let _v2ShakePower = 0;

  const V2_ACTS = [
    {
      id: "ac_start_countdown", title: "Act: Mulai Timer Countdown HUD",
      fields: [["Detik Hitung Mundur", "sec", "number"], ["Warna Teks", "col", "color"]],
      run: d => {
        _v2CountdownVal = Math.max(1, Number(d.sec) || 30);
        _v2CountdownActive = true;
        let box = document.getElementById("nl-v2-countdown");
        if (!box) {
          box = document.createElement("div");
          box.id = "nl-v2-countdown";
          box.style.cssText = "position:fixed;top:14px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.92);border:2px solid #38bdf8;border-radius:10px;padding:6px 16px;font-family:monospace;font-size:16px;font-weight:800;z-index:99990;pointer-events:none;";
          document.body.appendChild(box);
        }
        box.style.color = d.col || "#38bdf8";
        box.style.borderColor = d.col || "#38bdf8";
        box.style.display = "block";
        box.textContent = "⏱ " + _v2CountdownVal + "s";
      }
    },
    {
      id: "ac_explode_xyz", title: "Act: Ledakkan Koordinat XYZ",
      fields: [["X", "x", "number"], ["Y", "y", "number"], ["Z", "z", "number"], ["Radius", "rad", "number"]],
      run: d => { if (typeof buatLedakan === "function") buatLedakan(new THREE.Vector3(Number(d.x) || 0, Number(d.y) || 1, Number(d.z) || 0), Number(d.rad) || 8); }
    },
    {
      id: "ac_fire_projectile", title: "Act: Tembakkan Peluru dari Objek",
      fields: [["Nama Objek Penembak", "target", "target"], ["Ledakan Besar", "big", "sel", [["false", "Peluru Biasa"], ["true", "Peluru Meriam"]]]],
      run: d => {
        const o = v2FindObj(d.target);
        if (!o || typeof scene === "undefined" || typeof daftarPeluru === "undefined") return;
        const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(o.quaternion).normalize();
        const p = new THREE.Mesh(new THREE.SphereGeometry(d.big === "true" ? 0.45 : 0.22, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff5500 }));
        p.position.copy(o.position).addScaledVector(dir, 1.5);
        scene.add(p);
        daftarPeluru.push({ mesh: p, dir, umur: 75, besar: d.big === "true" });
      }
    },
    {
      id: "ac_pulse_scale", title: "Act: Kalikan Skala Objek",
      fields: [["Nama Objek", "target", "target"], ["Faktor Skala (misal 1.5)", "mul", "number"]],
      run: d => { const o = v2FindObj(d.target); if (o) o.scale.multiplyScalar(Math.max(0.1, Number(d.mul) || 1.2)); }
    },
    {
      id: "ac_random_color", title: "Act: Ubah Warna Objek Acak",
      fields: [["Nama Objek", "target", "target"]],
      run: d => { const o = v2FindObj(d.target); if (o && o.material) o.material.color.setHSL(Math.random(), 0.85, 0.55); }
    },
    {
      id: "ac_bind_trigger", title: "Act: Hubungkan Objek ke Saklar",
      fields: [["Nama Objek", "target", "target"], ["Nama Saklar/Tombol", "sw", "target"]],
      run: d => { const o = v2FindObj(d.target); if (o) o.userData.triggerBy = String(d.sw || "").trim(); }
    },
    {
      id: "ac_freeze_player", title: "Act: Bekukan Gerak Pemain (Stun)",
      fields: [["Durasi Beku (detik)", "sec", "number"]],
      run: d => { _v2FreezeUntil = performance.now() + Math.max(0.2, Number(d.sec) || 2) * 1000; }
    },
    {
      id: "ac_tp_to_obj", title: "Act: Teleport Pemain ke Objek",
      fields: [["Nama Objek/NPC Tujuan", "target", "target"], ["Tinggi Tambahan Y", "oy", "number"]],
      run: d => { const o = v2FindObj(d.target); if (o && typeof player !== "undefined") player.position.set(o.position.x, o.position.y + (Number(d.oy) || 2), o.position.z); }
    },
    {
      id: "ac_set_player_yaw", title: "Act: Arahkan Pandangan Pemain (Deg)",
      fields: [["Sudut Arah (0-360)", "deg", "number"]],
      run: d => { const rad = ((Number(d.deg) || 0) * Math.PI) / 180; if (typeof camYaw !== "undefined") camYaw = rad; if (typeof player !== "undefined") player.rotation.y = rad; }
    },
    {
      id: "ac_set_wanted", title: "Act: Atur Bintang Polisi (Wanted)",
      fields: [["Jumlah Bintang (0-5)", "star", "number"]],
      run: d => { if (typeof wantedLevel !== "undefined") wantedLevel = Math.max(0, Math.min(5, Math.round(Number(d.star) || 0))); }
    },

// =========================================================
// EXPANSION PACK V2: ACTION BARU BAGIAN 2 (KOTAK 3/6)
// =========================================================
    {
      id: "ac_set_nitro", title: "Act: Isi / Kosongkan Nitro Kendaraan",
      fields: [["Persen Nitro (0-100)", "pct", "number"]],
      run: d => { if (typeof nitroEnergi !== "undefined") nitroEnergi = Math.max(0, Math.min(100, Number(d.pct) || 100)); }
    },
    {
      id: "ac_boost_veh_up", title: "Act: Lontarkan Kendaraan ke Atas",
      fields: [["Ketinggian Tambahan", "up", "number"]],
      run: d => { if (typeof rakitanAktif !== "undefined" && rakitanAktif) { rakitanAktif.grup.position.y += Number(d.up) || 4; rakitanAktif.targetY = rakitanAktif.grup.position.y; } }
    },
    {
      id: "ac_eject_veh", title: "Act: Keluarkan Pemain dari Kendaraan",
      fields: [],
      run: () => {
        if (typeof mengemudiRakitan !== "undefined" && mengemudiRakitan) {
          mengemudiRakitan = false; adalahSopirRakitan = false; kursiAktif = null; rakitanAktif = null;
          if (typeof player !== "undefined") { player.visible = true; player.position.x += 2.5; }
        }
      }
    },
    {
      id: "ac_clear_tools", title: "Act: Kosongkan Semua Tool di Tas",
      fields: [],
      run: () => {
        if (typeof lepasToolDiTangan === "function") lepasToolDiTangan();
        if (typeof daftarCustomTools !== "undefined") { daftarCustomTools.length = 0; if (typeof renderBackpackHotbar === "function") renderBackpackHotbar(); }
      }
    },
    {
      id: "ac_unequip_tool", title: "Act: Simpan Tool yang Dipegang",
      fields: [],
      run: () => { if (typeof lepasToolDiTangan === "function") lepasToolDiTangan(); if (typeof renderBackpackHotbar === "function") renderBackpackHotbar(); }
    },
    {
      id: "ac_screen_fade", title: "Act: Efek Layar Gelap (Fade)",
      fields: [["Durasi Gelap (detik)", "sec", "number"]],
      run: d => {
        let ov = document.getElementById("nl-v2-fade");
        if (!ov) {
          ov = document.createElement("div");
          ov.id = "nl-v2-fade";
          ov.style.cssText = "position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:99989;transition:opacity 0.35s;";
          document.body.appendChild(ov);
        }
        ov.style.opacity = "1";
        setTimeout(() => { ov.style.opacity = "0"; }, Math.max(0.3, Number(d.sec) || 1.2) * 1000);
      }
    },
    {
      id: "ac_cam_shake", title: "Act: Getarkan Kamera Layar (Gempa)",
      fields: [["Kekuatan Getar (0.1 - 1.5)", "pow", "number"]],
      run: d => { _v2ShakePower = Math.max(0.1, Math.min(1.5, Number(d.pow) || 0.5)); }
    },
    {
      id: "ac_send_sys_chat", title: "Act: Kirim Pengumuman ke Chat",
      fields: [["Isi Pesan", "msg", "text"]],
      run: d => { if (typeof socKirimChat === "function" && d.msg) socKirimChat("[SISTEM] " + d.msg); }
    },
    {
      id: "ac_set_fog_density", title: "Act: Ubah Ketebalan Kabut",
      fields: [["Kepadatan (0.001 - 0.05)", "dens", "number"]],
      run: d => { if (typeof scene !== "undefined" && scene.fog) scene.fog.density = Math.max(0, Math.min(0.08, Number(d.dens) || 0.005)); }
    },
    {
      id: "ac_sync_var_global", title: "Act: Simpan SceneVar ke GlobalVars",
      fields: [["Nama Variabel", "vname", "text"]],
      run: d => {
        if (typeof sceneVars !== "undefined" && typeof globalVars !== "undefined" && d.vname) {
          globalVars[d.vname] = sceneVars[d.vname];
          if (typeof simpanGlobalVars === "function") simpanGlobalVars();
        }
      }
    }
  ];

  const V2_ALL = {};
  V2_EVENTS.forEach(e => {
    const defData = {};
    e.fields.forEach(f => { defData[f.at(1)] = f.at(2) === "number" ? 0 : ""; });
    V2_ALL[e.id] = { cat: "event", title: e.title, fields: e.fields, defData, outputs: [{ id: "out_0", label: "Next" }] };
  });
  V2_CONDS.forEach(c => {
    const defData = {};
    c.fields.forEach(f => { defData[f.at(1)] = f.at(2) === "number" ? 0 : (f.at(2) === "sel" ? f.at(3).at(0).at(0) : ""); });
    V2_ALL[c.id] = { cat: "condition", title: c.title, fields: c.fields, defData, eval: c.eval, outputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] };
  });
  V2_ACTS.forEach(a => {
    const defData = {};
    a.fields.forEach(f => { defData[f.at(1)] = f.at(2) === "number" ? 1 : (f.at(2) === "color" ? "#38bdf8" : (f.at(2) === "sel" ? f.at(3).at(0).at(0) : "")); });
    V2_ALL[a.id] = { cat: "action", title: a.title, fields: a.fields, defData, run: a.run, outputs: [{ id: "out_0", label: "Next" }] };
  });

// =========================================================
// EXPANSION PACK V2: EKSEKUTOR & PEMICU EVENT (KOTAK 4/6)
// =========================================================
  const _prevChainV2 = window.jalankanRantaiEkspansi;
  window.jalankanRantaiEkspansi = function (graph, fromNodeId, portId = "out_0", depth = 0) {
    if (!graph || depth > 35) return;
    const wire = graph.wires.find(w => w.fromNode === fromNodeId && w.fromPort === portId);
    if (!wire) return;
    const nd = graph.nodes.find(n => n.id === wire.toNode);
    if (!nd) return;

    const spec = V2_ALL[nd.type];
    if (spec) {
      const d = nd.data || {};
      if (spec.cat === "condition") {
        let ok = false;
        try { ok = !!spec.eval(d); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, ok ? "out_0" : "out_1", depth + 1);
      } else if (spec.cat === "action") {
        try { spec.run(d); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
      }
      return;
    }

    if (typeof _prevChainV2 === "function") _prevChainV2(graph, fromNodeId, portId, depth);
  };

  function picuEventV2(evType, filterFn) {
    if ((typeof modeDev !== "undefined" && modeDev) || !plotAktifId || !Array.isArray(window.daftarDialogGraph)) return;
    window.daftarDialogGraph.forEach(g => {
      if (g.aktif === false) return;
      (g.nodes || []).forEach(nd => {
        if (nd.type === evType && (!filterFn || filterFn(nd.data || {}))) {
          window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
        }
      });
    });
  }

  // Kaitkan Event Tembakan & Ayun Tool
  if (typeof gunakanToolAktif === "function" && !gunakanToolAktif._v2Hooked) {
    const _asliToolV2 = gunakanToolAktif;
    gunakanToolAktif = function () {
      const nm = typeof toolDipakaiAktif !== "undefined" && toolDipakaiAktif ? toolDipakaiAktif.nama : "";
      _asliToolV2();
      picuEventV2("ev_on_tool_use", d => !d.toolName || String(d.toolName).trim() === nm);
    };
    gunakanToolAktif._v2Hooked = true;
  }

  // Kaitkan Event Chat Command
  if (typeof socKirimChat === "function" && !socKirimChat._v2Hooked) {
    const _asliChatV2 = socKirimChat;
    socKirimChat = function (teks) {
      _asliChatV2(teks);
      const low = String(teks || "").toLowerCase();
      picuEventV2("ev_on_chat_cmd", d => d.keyword && low.includes(String(d.keyword).toLowerCase().trim()));
    };
    socKirimChat._v2Hooked = true;
  }

  // Kaitkan Event Lompat, Harpoon/Klakson & Klik Tembak
  window.addEventListener("keydown", e => {
    if ((typeof modeDev !== "undefined" && modeDev) || !plotAktifId) return;
    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.code === "Space" && typeof diTanah !== "undefined" && diTanah) picuEventV2("ev_on_jump");
    if (e.code === "KeyH") picuEventV2("ev_on_horn_harpoon");
  });

  window.addEventListener("mousedown", e => {
    if ((typeof modeDev !== "undefined" && modeDev) || e.button !== 0 || e.target.tagName !== "CANVAS") return;
    if (!(typeof toolDipakaiAktif !== "undefined" && toolDipakaiAktif)) picuEventV2("ev_on_shoot");
  });

  window.addEventListener("orientationchange", () => picuEventV2("ev_on_orientation"));

// =========================================================
// EXPANSION PACK V2: STATE WATCHER & DROPDOWN (KOTAK 5/6)
// =========================================================
  let _lastMoneyV2 = null;
  let _lastVarsSnapV2 = {};
  const _inZoneSetV2 = new Set();
  let _vehBrokenFiredV2 = false;
  let _nightFiredV2 = false;
  let _freezeLockPos = null;

  (function loopEfekCepatV2() {
    requestAnimationFrame(loopEfekCepatV2);
    if (_v2ShakePower > 0.01 && typeof camera !== "undefined") {
      camera.position.x += (Math.random() - 0.5) * _v2ShakePower;
      camera.position.y += (Math.random() - 0.5) * _v2ShakePower;
      _v2ShakePower *= 0.88;
    }
    if (_v2FreezeUntil > performance.now() && typeof player !== "undefined") {
      if (!_freezeLockPos) _freezeLockPos = player.position.clone();
      player.position.copy(_freezeLockPos);
    } else {
      _freezeLockPos = null;
    }
  })();

  setInterval(() => {
    if (_v2CountdownActive) {
      _v2CountdownVal = Math.max(0, _v2CountdownVal - 1);
      const box = document.getElementById("nl-v2-countdown");
      if (box) box.textContent = "⏱ " + _v2CountdownVal + "s";
      if (_v2CountdownVal <= 0) {
        _v2CountdownActive = false;
        if (box) box.style.display = "none";
        picuEventV2("ev_on_countdown_end");
      }
    }

    if ((typeof modeDev !== "undefined" && modeDev) || !plotAktifId) return;

    if (typeof totalUang !== "undefined") {
      if (_lastMoneyV2 !== null && totalUang !== _lastMoneyV2) picuEventV2("ev_on_money_change");
      _lastMoneyV2 = totalUang;
    }

    if (typeof sceneVars !== "undefined") {
      Object.keys(sceneVars).forEach(k => {
        if (_lastVarsSnapV2[k] !== undefined && _lastVarsSnapV2[k] !== sceneVars[k]) {
          picuEventV2("ev_on_var_change", d => String(d.vname || "").trim() === k);
        }
        _lastVarsSnapV2[k] = sceneVars[k];
      });
    }

    if (typeof rakitanAktif !== "undefined" && rakitanAktif) {
      if (rakitanAktif.rusak && !_vehBrokenFiredV2) { _vehBrokenFiredV2 = true; picuEventV2("ev_on_veh_break"); }
      else if (!rakitanAktif.rusak) _vehBrokenFiredV2 = false;
    }

    if (typeof scene !== "undefined" && scene.background) {
      const hex = scene.background.getHex();
      const isNight = hex === 0x090d16 || hex === 0x0b0720;
      if (isNight && !_nightFiredV2) { _nightFiredV2 = true; picuEventV2("ev_on_night_time"); }
      else if (!isNight) _nightFiredV2 = false;
    }

    if (typeof player !== "undefined" && Array.isArray(window.daftarDialogGraph)) {
      window.daftarDialogGraph.forEach(g => {
        if (g.aktif === false) return;
        (g.nodes || []).filter(n => n.type === "ev_on_zone_exit").forEach(nd => {
          const d = nd.data || {};
          const inside = Math.abs(player.position.x - (Number(d.cx) || 0)) <= (Number(d.rad) || 5) &&
                         Math.abs(player.position.z - (Number(d.cz) || 0)) <= (Number(d.rad) || 5);
          if (inside) _inZoneSetV2.add(nd.id);
          else if (_inZoneSetV2.has(nd.id)) {
            _inZoneSetV2.delete(nd.id);
            window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
          }
        });
      });
    }
  }, 1000);

// =========================================================
// EXPANSION PACK V2: DROPDOWN & INSPECTOR (KOTAK 6/6)
// =========================================================
  function pasangDropdownV2() {
    const map = [
      { id: "nl-add-ev", label: "★ Event Lanjutan", list: V2_EVENTS, cut: "Ev: " },
      { id: "nl-add-cd", label: "★ Condition Lanjutan", list: V2_CONDS, cut: "Cek: " },
      { id: "nl-add-ac", label: "★ Action Lanjutan", list: V2_ACTS, cut: "Act: " }
    ];

    map.forEach(cfg => {
      const sel = document.getElementById(cfg.id);
      if (!sel || sel.dataset.v2Added === "1") return;
      sel.dataset.v2Added = "1";

      const og = document.createElement("optgroup");
      og.label = cfg.label;
      cfg.list.forEach(it => {
        const opt = document.createElement("option");
        opt.value = it.id;
        opt.textContent = it.title.replace(cfg.cut, "");
        og.appendChild(opt);
      });
      sel.appendChild(og);

      sel.addEventListener("change", e => {
        const spec = V2_ALL[e.target.value];
        if (!spec) return;
        e.stopImmediatePropagation();
        const key = e.target.value;
        e.target.value = "";
        const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
        if (!g) return;
        g.nodes.push({
          id: "nd_" + Date.now() + "_" + Math.floor(Math.random() * 999),
          cat: spec.cat,
          type: key,
          x: 170 + Math.round(Math.random() * 50),
          y: 100 + Math.round(Math.random() * 50),
          data: JSON.parse(JSON.stringify(spec.defData)),
          outputs: JSON.parse(JSON.stringify(spec.outputs))
        });
        if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
        if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
      }, true);
    });
  }

  document.addEventListener("click", e => {
    const card = e.target.closest(".nl-card");
    if (!card || e.target.closest("[data-del-nd]")) return;
    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    const nd = g && g.nodes.find(n => n.id === card.dataset.nodeId);
    const spec = nd && V2_ALL[nd.type];
    if (!spec) return;

    setTimeout(() => {
      const box = document.getElementById("nl-inspector");
      if (!box) return;
      if (!nd.data) nd.data = JSON.parse(JSON.stringify(spec.defData));
      const d = nd.data;

      const h = card.querySelector(".nl-chead span");
      if (h) h.textContent = spec.title;
      box.innerHTML = "<b style='color:#facc15;'>" + spec.title + "</b>";

      if (spec.fields.length === 0) {
        box.innerHTML += "<div style='color:#94a3b8;font-size:11px;'>Otomatis aktif tanpa parameter tambahan.</div>";
        return;
      }

      const daftarTarget = Array.of();
      if (typeof daftarNpcPlot !== "undefined") daftarNpcPlot.forEach(n => { if (n.nama) daftarTarget.push(n.nama); });
      if (typeof semuaObjekKota !== "undefined") semuaObjekKota.forEach(m => {
        const nm = m.userData.namaCustom || m.userData.jenis;
        if (nm && !daftarTarget.includes(nm)) daftarTarget.push(nm);
      });

      spec.fields.forEach(f => {
        const [label, key, tipe, opts] = f;
        const wrap = document.createElement("label");
        wrap.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
        wrap.innerHTML = "<span>" + label + "</span>";

        const simpan = val => {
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
            op.value = o.at(0); op.textContent = o.at(1);
            if (String(d[key]) === String(o.at(0))) op.selected = true;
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

          if (tipe === "target" && daftarTarget.length > 0) {
            const pick = document.createElement("select");
            pick.style.cssText = "margin:2px 0 0 0;padding:2px 4px;font-size:10px;background:#1e293b;color:#38bdf8;";
            pick.innerHTML = "<option value=''>-- Pilih Cepat --</option>" + daftarTarget.map(nm => "<option value='" + nm + "'>" + nm + "</option>").join("");
            pick.onchange = ev => { if (ev.target.value) { inp.value = ev.target.value; simpan(ev.target.value); } };
            wrap.appendChild(pick);
          }
        }
        box.appendChild(wrap);
      });
    }, 15);
  }, true);

  setInterval(() => {
    const modal = document.getElementById("node-logic-studio-modal");
    if (modal && getComputedStyle(modal).display !== "none") pasangDropdownV2();
  }, 300);
})();
// =========================================================
// RANDOM & RNG STUDIO PACK: 16 FITUR ACAK (KOTAK 1/4)
// Tempel paling bawah di file Node & Event Studio
// =========================================================
(function initRandomRngNodePack() {
  function rngInt(min, max) {
    const a = Math.min(Number(min) || 0, Number(max) || 0);
    const b = Math.max(Number(min) || 0, Number(max) || 0);
    return Math.floor(Math.random() * (b - a + 1)) + a;
  }

  function rngFindObj(nama) {
    if (!nama) return null;
    const clean = String(nama).trim();
    if (typeof daftarNpcPlot !== "undefined") {
      const npc = daftarNpcPlot.find(n => n.nama === clean || n.id === clean);
      if (npc && npc.mesh) return npc.mesh;
    }
    if (typeof semuaObjekKota !== "undefined") {
      return semuaObjekKota.find(m => (m.userData.namaCustom || m.userData.jenis) === clean) || null;
    }
    return null;
  }

  const RNG_EVENTS = [
    { id: "ev_rand_timer", title: "Ev: Timer Jeda Acak (Detik)", fields: [["Min Detik", "minSec", "number"], ["Max Detik", "maxSec", "number"]] },
    { id: "ev_rand_tick", title: "Ev: Peluang Acak Tiap Detik (%)", fields: [["Peluang per Detik (1-100%)", "chance", "number"]] }
  ];

  const RNG_CONDS = [
    { id: "cd_rand_dice", title: "Cek: Lempar Dadu (1 - Sisi)", fields: [["Jumlah Sisi Dadu", "sides", "number"], ["Op", "op", "sel", [[">=", ">="], ["<=", "<="], ["==", "=="]]], ["Angka Target", "target", "number"]], eval: d => { const roll = rngInt(1, Math.max(2, d.sides || 6)); return d.op === ">=" ? roll >= d.target : (d.op === "<=" ? roll <= d.target : roll === Number(d.target)); } },
    { id: "cd_rand_coin", title: "Cek: Lempar Koin (50% / 50%)", fields: [], eval: () => Math.random() < 0.5 },
    { id: "cd_rand_luck_var", title: "Cek: Peluang + Bonus Variabel Luck", fields: [["Peluang Dasar (%)", "base", "number"], ["Nama Var Bonus (Luck)", "luckVar", "text"]], eval: d => { const bonus = (typeof sceneVars !== "undefined" && d.luckVar) ? (Number(sceneVars[d.luckVar]) || 0) : 0; return (Math.random() * 100) <= ((Number(d.base) || 10) + bonus); } },
    { id: "cd_rand_pick_check", title: "Cek: Undi Daftar Kata Cocok", fields: [["Daftar Kata (pisah koma)", "list", "text"], ["Kata Menang", "win", "text"]], eval: d => { const arr = String(d.list || "").split(",").map(s => s.trim()).filter(Boolean); if (!arr.length) return false; const picked = arr.at(Math.floor(Math.random() * arr.length)); return picked.toLowerCase() === String(d.win || "").trim().toLowerCase(); } },
    { id: "cd_var_in_rand_range", title: "Cek: Variabel di Rentang Acak", fields: [["Nama SceneVar", "vname", "text"], ["Batas Bawah", "min", "number"], ["Batas Atas", "max", "number"]], eval: d => { if (typeof sceneVars === "undefined") return false; const v = Number(sceneVars[d.vname]) || 0; const r = rngInt(d.min, d.max); return v >= r; } }
  ];

// =========================================================
// RANDOM & RNG STUDIO PACK: ACTION ACAK (KOTAK 2/4)
// =========================================================
  const RNG_ACTS = [
    {
      id: "ac_rand_branch", title: "Act: Gacha Cabang Acak (Multi-Jalur)",
      fields: [["Jumlah Jalur (2 - 4)", "ways", "number"]],
      multiOut: true
    },
    {
      id: "ac_rand_tp_area", title: "Act: Teleport Pemain ke Titik Acak",
      fields: [["Min X", "minX", "number"], ["Max X", "maxX", "number"], ["Min Z", "minZ", "number"], ["Max Z", "maxZ", "number"], ["Tinggi Y", "y", "number"]],
      run: d => { if (typeof player !== "undefined") player.position.set(rngInt(d.minX, d.maxX), Number(d.y) || 2, rngInt(d.minZ, d.maxZ)); }
    },
    {
      id: "ac_rand_spawn_obj", title: "Act: Spawn Blok Acak di Sekitar Pemain",
      fields: [["Jenis Blok (part_block/tnt_barrel)", "jenis", "text"], ["Radius Sebaran (m)", "rad", "number"], ["Tinggi Y", "y", "number"]],
      run: d => {
        if (typeof taruhObjek !== "function" || typeof player === "undefined") return;
        const r = Math.max(2, Number(d.rad) || 10);
        const rx = Math.round(player.position.x + (Math.random() * 2 - 1) * r);
        const rz = Math.round(player.position.z + (Math.random() * 2 - 1) * r);
        const hex = "#" + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0");
        taruhObjek(String(d.jenis || "part_block").trim(), rx, rz, { y: Number(d.y) || 2, warna: hex, anchored: true });
      }
    },
    {
      id: "ac_rand_text_var", title: "Act: Pilih Teks Acak ke Variabel",
      fields: [["Nama SceneVar", "vname", "text"], ["Pilihan (pisah koma)", "list", "text"]],
      run: d => {
        if (typeof sceneVars === "undefined" || !d.vname) return;
        const arr = String(d.list || "Item A,Item B,Zonk").split(",").map(s => s.trim()).filter(Boolean);
        sceneVars[d.vname] = arr.length ? arr.at(Math.floor(Math.random() * arr.length)) : "";
        if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true);
      }
    },
    {
      id: "ac_rand_money", title: "Act: Hadiah / Potong Uang Acak",
      fields: [["Min Uang ($)", "min", "number"], ["Max Uang ($)", "max", "number"]],
      run: d => {
        if (typeof totalUang === "undefined") return;
        totalUang = Math.max(0, totalUang + rngInt(d.min, d.max));
        if (typeof simpanUangKeBrowser === "function") simpanUangKeBrowser();
      }
    },
    {
      id: "ac_rand_move_obj", title: "Act: Pindah Objek ke Posisi Acak",
      fields: [["Nama Objek", "target", "target"], ["Min X", "minX", "number"], ["Max X", "maxX", "number"], ["Min Z", "minZ", "number"], ["Max Z", "maxZ", "number"]],
      run: d => {
        const o = rngFindObj(d.target);
        if (o) { o.position.x = rngInt(d.minX, d.maxX); o.position.z = rngInt(d.minZ, d.maxZ); }
      }
    },
    {
      id: "ac_rand_env", title: "Act: Acak Cuaca & Langit Kota",
      fields: [],
      run: () => {
        const modes = Array.of("siang", "sore", "malam", "neon");
        if (typeof setAtmosferScene === "function") setAtmosferScene(modes.at(Math.floor(Math.random() * modes.length)));
        if (typeof toggleHujan === "function") toggleHujan(Math.random() < 0.45);
      }
    },
    {
      id: "ac_rand_scale_obj", title: "Act: Acak Ukuran / Skala Objek",
      fields: [["Nama Objek", "target", "target"], ["Min Skala", "minS", "number"], ["Max Skala", "maxS", "number"]],
      run: d => {
        const o = rngFindObj(d.target);
        if (!o) return;
        const a = Math.max(0.2, Number(d.minS) || 0.5);
        const b = Math.max(a, Number(d.maxS) || 2.5);
        o.scale.setScalar(a + Math.random() * (b - a));
      }
    },
    {
      id: "ac_rand_sound", title: "Act: Bunyikan Nada Acak (Gacha FX)",
      fields: [["Min Hz", "minHz", "number"], ["Max Hz", "maxHz", "number"]],
      run: d => { if (typeof bunyiSynth === "function") bunyiSynth(rngInt(d.minHz || 300, d.maxHz || 950), 0.16, "triangle", 0.07); }
    }
  ];

  const RNG_SPECS = {};
  RNG_EVENTS.forEach(e => {
    const defData = { minSec: 2, maxSec: 6, chance: 25 };
    RNG_SPECS[e.id] = { cat: "event", title: e.title, fields: e.fields, defData, outputs: [{ id: "out_0", label: "Next" }] };
  });
  RNG_CONDS.forEach(c => {
    const defData = { sides: 6, op: ">=", target: 4, base: 30, luckVar: "Luck", list: "Menang,Zonk", win: "Menang", vname: "Skor", min: 1, max: 100 };
    RNG_SPECS[c.id] = { cat: "condition", title: c.title, fields: c.fields, defData, eval: c.eval, outputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] };
  });
  RNG_ACTS.forEach(a => {
    const defData = { ways: 3, minX: -20, maxX: 20, minZ: -20, maxZ: 20, y: 2, jenis: "part_block", rad: 12, vname: "Hadiah", list: "Pedang,Perisai,Uang,Zonk", min: 50, max: 300, target: "", minS: 0.5, maxS: 2.5, minHz: 350, maxHz: 900 };
    const outs = a.multiOut
      ? [{ id: "out_0", label: "Jalur 1" }, { id: "out_1", label: "Jalur 2" }, { id: "out_2", label: "Jalur 3" }]
      : [{ id: "out_0", label: "Next" }];
    RNG_SPECS[a.id] = { cat: "action", title: a.title, fields: a.fields, defData, run: a.run, multiOut: !!a.multiOut, outputs: outs };
  });

// =========================================================
// RANDOM & RNG STUDIO PACK: EKSEKUTOR & TIMER (KOTAK 3/4)
// =========================================================
  const _prevChainRng = window.jalankanRantaiEkspansi;
  window.jalankanRantaiEkspansi = function (graph, fromNodeId, portId = "out_0", depth = 0) {
    if (!graph || depth > 35) return;
    const wire = graph.wires.find(w => w.fromNode === fromNodeId && w.fromPort === portId);
    if (!wire) return;
    const nd = graph.nodes.find(n => n.id === wire.toNode);
    if (!nd) return;

    const spec = RNG_SPECS[nd.type];
    if (spec) {
      const d = nd.data || {};
      if (spec.cat === "condition") {
        let ok = false;
        try { ok = !!spec.eval(d); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, ok ? "out_0" : "out_1", depth + 1);
      } else if (spec.multiOut) {
        const jml = Math.max(2, Math.min(4, parseInt(d.ways, 10) || 3));
        const terpilih = Math.floor(Math.random() * jml);
        window.jalankanRantaiEkspansi(graph, nd.id, "out_" + terpilih, depth + 1);
      } else if (spec.cat === "action") {
        try { spec.run(d); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
      }
      return;
    }

    if (typeof _prevChainRng === "function") _prevChainRng(graph, fromNodeId, portId, depth);
  };

  const _rngNextTriggerMap = new Map();
  let _lastRngPid = null;

  setInterval(() => {
    const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
    if (pid !== _lastRngPid) {
      _lastRngPid = pid;
      _rngNextTriggerMap.clear();
    }
    if ((typeof modeDev !== "undefined" && modeDev) || !pid || !Array.isArray(window.daftarDialogGraph)) return;

    const now = performance.now();
    window.daftarDialogGraph.forEach(g => {
      if (g.aktif === false) return;
      (g.nodes || []).forEach(nd => {
        const d = nd.data || {};
        if (nd.type === "ev_rand_timer") {
          const k = g.id + ":" + nd.id;
          let targetTime = _rngNextTriggerMap.get(k);
          if (!targetTime) {
            const jeda = rngInt(Math.max(1, d.minSec || 2), Math.max(2, d.maxSec || 6)) * 1000;
            _rngNextTriggerMap.set(k, now + jeda);
          } else if (now >= targetTime) {
            const jeda = rngInt(Math.max(1, d.minSec || 2), Math.max(2, d.maxSec || 6)) * 1000;
            _rngNextTriggerMap.set(k, now + jeda);
            window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
          }
        } else if (nd.type === "ev_rand_tick") {
          const ch = Math.max(0.1, Math.min(100, Number(d.chance) || 15));
          if (Math.random() * 100 <= ch) {
            window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
          }
        }
      });
    });
  }, 1000);

// =========================================================
// RANDOM & RNG STUDIO PACK: DROPDOWN & INSPECTOR (KOTAK 4/4)
// =========================================================
  function pasangDropdownRng() {
    const map = [
      { id: "nl-add-ev", label: "★ Random / RNG Event", list: RNG_EVENTS, cut: "Ev: " },
      { id: "nl-add-cd", label: "★ Random / RNG Condition", list: RNG_CONDS, cut: "Cek: " },
      { id: "nl-add-ac", label: "★ Random / Gacha Action", list: RNG_ACTS, cut: "Act: " }
    ];

    map.forEach(cfg => {
      const sel = document.getElementById(cfg.id);
      if (!sel || sel.dataset.rngAdded === "1") return;
      sel.dataset.rngAdded = "1";

      const og = document.createElement("optgroup");
      og.label = cfg.label;
      cfg.list.forEach(it => {
        const opt = document.createElement("option");
        opt.value = it.id;
        opt.textContent = it.title.replace(cfg.cut, "");
        og.appendChild(opt);
      });
      sel.appendChild(og);

      sel.addEventListener("change", e => {
        const spec = RNG_SPECS[e.target.value];
        if (!spec) return;
        e.stopImmediatePropagation();
        const key = e.target.value;
        e.target.value = "";
        const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
        if (!g) return;
        g.nodes.push({
          id: "nd_" + Date.now() + "_" + Math.floor(Math.random() * 999),
          cat: spec.cat,
          type: key,
          x: 190 + Math.round(Math.random() * 50),
          y: 120 + Math.round(Math.random() * 50),
          data: JSON.parse(JSON.stringify(spec.defData)),
          outputs: JSON.parse(JSON.stringify(spec.outputs))
        });
        if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
        if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
      }, true);
    });
  }

  document.addEventListener("click", e => {
    const card = e.target.closest(".nl-card");
    if (!card || e.target.closest("[data-del-nd]")) return;
    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    const nd = g && g.nodes.find(n => n.id === card.dataset.nodeId);
    const spec = nd && RNG_SPECS[nd.type];
    if (!spec) return;

    setTimeout(() => {
      const box = document.getElementById("nl-inspector");
      if (!box) return;
      if (!nd.data) nd.data = JSON.parse(JSON.stringify(spec.defData));
      const d = nd.data;

      const h = card.querySelector(".nl-chead span");
      if (h) h.textContent = spec.title;
      box.innerHTML = "<b style='color:#facc15;'>" + spec.title + "</b>";

      if (spec.fields.length === 0) {
        box.innerHTML += "<div style='color:#94a3b8;font-size:11px;'>Peluang 50:50 otomatis tanpa parameter.</div>";
        return;
      }

      const daftarTarget = Array.of();
      if (typeof daftarNpcPlot !== "undefined") daftarNpcPlot.forEach(n => { if (n.nama) daftarTarget.push(n.nama); });
      if (typeof semuaObjekKota !== "undefined") semuaObjekKota.forEach(m => {
        const nm = m.userData.namaCustom || m.userData.jenis;
        if (nm && !daftarTarget.includes(nm)) daftarTarget.push(nm);
      });

      spec.fields.forEach(f => {
        const [label, key, tipe, opts] = f;
        const wrap = document.createElement("label");
        wrap.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
        wrap.innerHTML = "<span>" + label + "</span>";

        const simpan = val => {
          d[key] = tipe === "number" ? (parseFloat(val) || 0) : val;
          if (spec.multiOut && key === "ways") {
            const jml = Math.max(2, Math.min(4, parseInt(d.ways, 10) || 3));
            nd.outputs = Array.from({ length: jml }, (_, idx) => ({ id: "out_" + idx, label: "Jalur " + (idx + 1) }));
            if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
          }
          if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
          const desc = card.querySelector(".nl-desc");
          if (desc) desc.textContent = Object.keys(d).map(k => k + ":" + d[k]).slice(0, 2).join(" | ");
        };

        if (tipe === "sel") {
          const s = document.createElement("select");
          s.style.margin = "0";
          opts.forEach(o => {
            const op = document.createElement("option");
            op.value = o.at(0); op.textContent = o.at(1);
            if (String(d[key]) === String(o.at(0))) op.selected = true;
            s.appendChild(op);
          });
          s.onchange = ev => simpan(ev.target.value);
          wrap.appendChild(s);
        } else {
          const inp = document.createElement("input");
          inp.type = tipe === "number" ? "number" : "text";
          inp.step = "0.1";
          inp.value = d[key] !== undefined ? d[key] : "";
          inp.style.margin = "0";
          inp.oninput = ev => simpan(ev.target.value);
          wrap.appendChild(inp);

          if (tipe === "target" && daftarTarget.length > 0) {
            const pick = document.createElement("select");
            pick.style.cssText = "margin:2px 0 0 0;padding:2px 4px;font-size:10px;background:#1e293b;color:#38bdf8;";
            pick.innerHTML = "<option value=''>-- Pilih Cepat --</option>" + daftarTarget.map(nm => "<option value='" + nm + "'>" + nm + "</option>").join("");
            pick.onchange = ev => { if (ev.target.value) { inp.value = ev.target.value; simpan(ev.target.value); } };
            wrap.appendChild(pick);
          }
        }
        box.appendChild(wrap);
      });
    }, 15);
  }, true);

  setInterval(() => {
    const modal = document.getElementById("node-logic-studio-modal");
    if (modal && getComputedStyle(modal).display !== "none") pasangDropdownRng();
  }, 300);
})();

// =========================================================
// ULTIMATE STUDIO SUITE V3: FLOW, FISIKA, PROMPT, MP & PRESET (KOTAK 1/6)
// Tempel paling bawah di file Node & Event Studio
// =========================================================
(function initUltimateNodeSuiteV3() {
  const _v3CdMap = new Map();
  const _v3FlipMap = new Map();
  const _v3AttachedObjs = new Map();
  const _v3LiveWires = new Map();

  function v3FindObj(nama) {
    if (!nama) return null;
    const clean = String(nama).trim();
    if (clean.toLowerCase() === "player" && typeof player !== "undefined") return player;
    if (typeof daftarNpcPlot !== "undefined") {
      const npc = daftarNpcPlot.find(n => n.nama === clean || n.id === clean);
      if (npc && npc.mesh) return npc.mesh;
    }
    if (typeof semuaObjekKota !== "undefined") {
      return semuaObjekKota.find(m => (m.userData.namaCustom || m.userData.jenis) === clean) || null;
    }
    return null;
  }

  const V3_SPECS = {
    // 1. FLOW CONTROL
    fl_loop: {
      cat: "action", title: "Flow: Repeat / For-Loop (N Kali)",
      defData: { count: 5, delayMs: 150, idxVar: "LoopIndex" },
      outputs: [{ id: "out_0", label: "Tiap Putaran" }, { id: "out_1", label: "Selesai" }],
      runAsync: (graph, nd) => {
        const d = nd.data || {};
        const total = Math.max(1, Math.min(50, parseInt(d.count, 10) || 5));
        const jeda = Math.max(0, Number(d.delayMs) || 0);
        let i = 0;
        const step = () => {
          if (typeof modeDev !== "undefined" && modeDev) return;
          if (i < total) {
            i++;
            if (typeof sceneVars !== "undefined" && d.idxVar) sceneVars[d.idxVar] = i;
            window.jalankanRantaiEkspansi(graph, nd.id, "out_0", 1);
            if (jeda > 0) setTimeout(step, jeda);
            else step();
          } else {
            window.jalankanRantaiEkspansi(graph, nd.id, "out_1", 1);
          }
        };
        step();
      }
    },
    fl_sequence: {
      cat: "action", title: "Flow: Sequence (Pecah 3 Jalur)",
      defData: {},
      outputs: [{ id: "out_0", label: "Jalur 1" }, { id: "out_1", label: "Jalur 2" }, { id: "out_2", label: "Jalur 3" }],
      runAsync: (graph, nd) => {
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", 1);
        window.jalankanRantaiEkspansi(graph, nd.id, "out_1", 1);
        window.jalankanRantaiEkspansi(graph, nd.id, "out_2", 1);
      }
    },
    fl_cooldown: {
      cat: "condition", title: "Flow: Cooldown / Anti-Spam Gate",
      defData: { sec: 2.0 },
      outputs: [{ id: "out_0", label: "Siap (Pass)" }, { id: "out_1", label: "Cooldown" }],
      eval: (d, nd) => {
        const now = performance.now();
        const readyAt = _v3CdMap.get(nd.id) || 0;
        if (now < readyAt) return false;
        _v3CdMap.set(nd.id, now + Math.max(0.1, Number(d.sec) || 2) * 1000);
        return true;
      }
    },
    fl_flipflop: {
      cat: "condition", title: "Flow: Toggle Flip-Flop (A / B)",
      defData: {},
      outputs: [{ id: "out_0", label: "Jalur A (ON)" }, { id: "out_1", label: "Jalur B (OFF)" }],
      eval: (d, nd) => {
        const next = !_v3FlipMap.get(nd.id);
        _v3FlipMap.set(nd.id, next);
        return next;
      }
    },

    // 2. INTERAKSI DUNIA & FISIKA 3D
    cd_raycast_los: {
      cat: "condition", title: "Cek: Line-of-Sight (Terlihat NPC/Objek)",
      defData: { observer: "NPC #1", maxDist: 25 },
      outputs: [{ id: "out_0", label: "Terlihat" }, { id: "out_1", label: "Terhalang" }],
      eval: d => {
        const obs = v3FindObj(d.observer);
        if (!obs || typeof player === "undefined" || typeof semuaObjekKota === "undefined") return false;
        const pFrom = obs.position.clone().add(new THREE.Vector3(0, 1.2, 0));
        const pTo = player.position.clone().add(new THREE.Vector3(0, 1.0, 0));
        const dist = pFrom.distanceTo(pTo);
        if (dist > (Number(d.maxDist) || 25)) return false;
        const ray = new THREE.Raycaster(pFrom, pTo.clone().sub(pFrom).normalize(), 0.2, dist - 0.3);
        const dinding = semuaObjekKota.filter(o => o !== obs && o.visible && o.userData.collision);
        return ray.intersectObjects(dinding, false).length === 0;
      }
    },
    cd_touch_group: {
      cat: "condition", title: "Cek: Menyentuh Objek di Folder / Tag",
      defData: { filterType: "folder", value: "Folder Utama" },
      outputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }],
      eval: d => {
        if (typeof player === "undefined" || typeof semuaObjekKota === "undefined") return false;
        const val = String(d.value || "").trim().toLowerCase();
        const pBox = new THREE.Box3().setFromCenterAndSize(player.position, new THREE.Vector3(1.4, 2.2, 1.4));
        return semuaObjekKota.some(m => {
          if (!m.visible) return false;
          const cocok = d.filterType === "tag"
            ? String((m.userData.rbx && m.userData.rbx.tags) || "").toLowerCase().includes(val)
            : String(m.userData.folder || "Folder Utama").toLowerCase() === val;
          return cocok && pBox.intersectsBox(new THREE.Box3().setFromObject(m));
        });
      }
    },
// =========================================================
// ULTIMATE STUDIO SUITE V3: FLOW, FISIKA, PROMPT, MP & PRESET (KOTAK 1/6)
// Tempel paling bawah di file Node & Event Studio
// =========================================================
(function initUltimateNodeSuiteV3() {
  const _v3CdMap = new Map();
  const _v3FlipMap = new Map();
  const _v3AttachedObjs = new Map();
  const _v3LiveWires = new Map();

  function v3FindObj(nama) {
    if (!nama) return null;
    const clean = String(nama).trim();
    if (clean.toLowerCase() === "player" && typeof player !== "undefined") return player;
    if (typeof daftarNpcPlot !== "undefined") {
      const npc = daftarNpcPlot.find(n => n.nama === clean || n.id === clean);
      if (npc && npc.mesh) return npc.mesh;
    }
    if (typeof semuaObjekKota !== "undefined") {
      return semuaObjekKota.find(m => (m.userData.namaCustom || m.userData.jenis) === clean) || null;
    }
    return null;
  }

  const V3_SPECS = {
    // 1. FLOW CONTROL
    fl_loop: {
      cat: "action", title: "Flow: Repeat / For-Loop (N Kali)",
      defData: { count: 5, delayMs: 150, idxVar: "LoopIndex" },
      outputs: [{ id: "out_0", label: "Tiap Putaran" }, { id: "out_1", label: "Selesai" }],
      runAsync: (graph, nd) => {
        const d = nd.data || {};
        const total = Math.max(1, Math.min(50, parseInt(d.count, 10) || 5));
        const jeda = Math.max(0, Number(d.delayMs) || 0);
        let i = 0;
        const step = () => {
          if (typeof modeDev !== "undefined" && modeDev) return;
          if (i < total) {
            i++;
            if (typeof sceneVars !== "undefined" && d.idxVar) sceneVars[d.idxVar] = i;
            window.jalankanRantaiEkspansi(graph, nd.id, "out_0", 1);
            if (jeda > 0) setTimeout(step, jeda);
            else step();
          } else {
            window.jalankanRantaiEkspansi(graph, nd.id, "out_1", 1);
          }
        };
        step();
      }
    },
    fl_sequence: {
      cat: "action", title: "Flow: Sequence (Pecah 3 Jalur)",
      defData: {},
      outputs: [{ id: "out_0", label: "Jalur 1" }, { id: "out_1", label: "Jalur 2" }, { id: "out_2", label: "Jalur 3" }],
      runAsync: (graph, nd) => {
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", 1);
        window.jalankanRantaiEkspansi(graph, nd.id, "out_1", 1);
        window.jalankanRantaiEkspansi(graph, nd.id, "out_2", 1);
      }
    },
    fl_cooldown: {
      cat: "condition", title: "Flow: Cooldown / Anti-Spam Gate",
      defData: { sec: 2.0 },
      outputs: [{ id: "out_0", label: "Siap (Pass)" }, { id: "out_1", label: "Cooldown" }],
      eval: (d, nd) => {
        const now = performance.now();
        const readyAt = _v3CdMap.get(nd.id) || 0;
        if (now < readyAt) return false;
        _v3CdMap.set(nd.id, now + Math.max(0.1, Number(d.sec) || 2) * 1000);
        return true;
      }
    },
    fl_flipflop: {
      cat: "condition", title: "Flow: Toggle Flip-Flop (A / B)",
      defData: {},
      outputs: [{ id: "out_0", label: "Jalur A (ON)" }, { id: "out_1", label: "Jalur B (OFF)" }],
      eval: (d, nd) => {
        const next = !_v3FlipMap.get(nd.id);
        _v3FlipMap.set(nd.id, next);
        return next;
      }
    },

    // 2. INTERAKSI DUNIA & FISIKA 3D
    cd_raycast_los: {
      cat: "condition", title: "Cek: Line-of-Sight (Terlihat NPC/Objek)",
      defData: { observer: "NPC #1", maxDist: 25 },
      outputs: [{ id: "out_0", label: "Terlihat" }, { id: "out_1", label: "Terhalang" }],
      eval: d => {
        const obs = v3FindObj(d.observer);
        if (!obs || typeof player === "undefined" || typeof semuaObjekKota === "undefined") return false;
        const pFrom = obs.position.clone().add(new THREE.Vector3(0, 1.2, 0));
        const pTo = player.position.clone().add(new THREE.Vector3(0, 1.0, 0));
        const dist = pFrom.distanceTo(pTo);
        if (dist > (Number(d.maxDist) || 25)) return false;
        const ray = new THREE.Raycaster(pFrom, pTo.clone().sub(pFrom).normalize(), 0.2, dist - 0.3);
        const dinding = semuaObjekKota.filter(o => o !== obs && o.visible && o.userData.collision);
        return ray.intersectObjects(dinding, false).length === 0;
      }
    },
    cd_touch_group: {
      cat: "condition", title: "Cek: Menyentuh Objek di Folder / Tag",
      defData: { filterType: "folder", value: "Folder Utama" },
      outputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }],
      eval: d => {
        if (typeof player === "undefined" || typeof semuaObjekKota === "undefined") return false;
        const val = String(d.value || "").trim().toLowerCase();
        const pBox = new THREE.Box3().setFromCenterAndSize(player.position, new THREE.Vector3(1.4, 2.2, 1.4));
        return semuaObjekKota.some(m => {
          if (!m.visible) return false;
          const cocok = d.filterType === "tag"
            ? String((m.userData.rbx && m.userData.rbx.tags) || "").toLowerCase().includes(val)
            : String(m.userData.folder || "Folder Utama").toLowerCase() === val;
          return cocok && pBox.intersectsBox(new THREE.Box3().setFromObject(m));
        });
      }
    },
// =========================================================
// ULTIMATE STUDIO SUITE V3: AVATAR, PROMPT, UI 3D & MP (KOTAK 2/6)
// =========================================================
    ac_attach_player: {
      cat: "action", title: "Act: Tempel / Lepas Objek ke Pemain",
      defData: { targetName: "Kotak1", mode: "attach", slot: "handR" },
      outputs: [{ id: "out_0", label: "Next" }],
      run: d => {
        const obj = v3FindObj(d.targetName);
        if (!obj || typeof player === "undefined") return;
        if (d.mode === "detach") {
          _v3AttachedObjs.delete(obj);
          obj.userData.anchored = false;
          return;
        }
        obj.userData.anchored = true;
        obj.userData.collision = false;
        _v3AttachedObjs.set(obj, d.slot || "handR");
      }
    },

    // 3. INPUT PROMPT & AVATAR DINAMIS
    ac_input_prompt: {
      cat: "action", title: "Act: Popup Input Jawaban / PIN",
      defData: { title: "Masukkan Kode PIN:", varName: "InputUser", expected: "1234" },
      outputs: [{ id: "out_0", label: "Cocok (Benar)" }, { id: "out_1", label: "Salah / Batal" }],
      runAsync: (graph, nd) => {
        const d = nd.data || {};
        let pop = document.getElementById("nl-v3-prompt-box");
        if (!pop) {
          pop = document.createElement("div");
          pop.id = "nl-v3-prompt-box";
          pop.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:320px;max-width:90vw;background:rgba(15,23,42,0.97);border:2px solid #38bdf8;border-radius:14px;padding:16px;z-index:99998;color:#f8fafc;display:grid;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,0.9);";
          document.body.appendChild(pop);
        }
        pop.innerHTML =
          "<b style='color:#38bdf8;font-size:13px;'>" + (d.title || "Masukkan Jawaban:") + "</b>" +
          "<input type='text' id='nl-v3-prompt-in' placeholder='Ketik di sini...' style='margin:0;padding:8px;'>" +
          "<div style='display:grid;grid-template-columns:1fr 1fr;gap:6px;'>" +
          "<button type='button' id='nl-v3-prompt-ok' class='btn-hijau' style='margin:0;'>Kirim</button>" +
          "<button type='button' id='nl-v3-prompt-no' class='btn-merah' style='margin:0;'>Batal</button></div>";
        pop.style.display = "grid";
        const inp = document.getElementById("nl-v3-prompt-in");
        inp.focus();

        const selesai = isOk => {
          pop.style.display = "none";
          window.jalankanRantaiEkspansi(graph, nd.id, isOk ? "out_0" : "out_1", 1);
        };
        document.getElementById("nl-v3-prompt-ok").onclick = () => {
          const val = inp.value.trim();
          if (typeof sceneVars !== "undefined" && d.varName) sceneVars[d.varName] = val;
          const exp = String(d.expected || "").trim();
          selesai(!exp || val.toLowerCase() === exp.toLowerCase());
        };
        document.getElementById("nl-v3-prompt-no").onclick = () => selesai(false);
      }
    },
    ac_avatar_mod: {
      cat: "action", title: "Act: Ubah Warna & Skala Avatar",
      defData: { part: "torso", color: "#ef4444", scaleH: 1.0, scaleW: 1.0 },
      outputs: [{ id: "out_0", label: "Next" }],
      run: d => {
        if (typeof window.rbxAvatarCfg === "undefined") return;
        const cfg = window.rbxAvatarCfg;
        if (d.part === "all") Object.keys(cfg.colors).forEach(k => { cfg.colors[k] = d.color; });
        else if (cfg.colors[d.part] !== undefined) cfg.colors[d.part] = d.color;
        if (Number(d.scaleH) > 0) cfg.scale.height = Math.max(0.4, Math.min(3, Number(d.scaleH)));
        if (Number(d.scaleW) > 0) cfg.scale.width = Math.max(0.4, Math.min(3, Number(d.scaleW)));
        if (typeof window.terapkanRbxAvatarKePlayer === "function") window.terapkanRbxAvatarKePlayer();
      }
    },
    ac_avatar_equip: {
      cat: "action", title: "Act: Pasang / Lepas Aksesori Avatar",
      defData: { slot: "hat", itemId: "hat_crown" },
      outputs: [{ id: "out_0", label: "Next" }],
      run: d => {
        if (typeof window.rbxAvatarCfg === "undefined") return;
        if (d.itemId && d.itemId !== "None" && typeof window.unlockAvatarAccessory === "function") {
          window.unlockAvatarAccessory(d.itemId, d.itemId);
        }
        window.rbxAvatarCfg.accessories[d.slot || "hat"] = d.itemId || "None";
        if (typeof window.terapkanRbxAvatarKePlayer === "function") window.terapkanRbxAvatarKePlayer();
      }
    },

    // 4. UI 3D & MULTIPLAYER BROADCAST
    ac_ui3d_hp: {
      cat: "action", title: "Act: Ubah Teks & HP Bar UI 3D",
      defData: { teksMatch: "HP", newText: "BOSS HP", hpVal: 80, maxHp: 100 },
      outputs: [{ id: "out_0", label: "Next" }],
      run: d => {
        if (typeof g3Baca !== "function" || typeof g3Simpan !== "function") return;
        const list = g3Baca();
        const key = String(d.teksMatch || "").toLowerCase();
        let ubah = false;
        list.forEach(it => {
          if (!key || String(it.teks || "").toLowerCase().includes(key) || it.id === d.teksMatch) {
            if (d.newText) it.teks = d.newText;
            it.hp = Number(d.hpVal) || 0;
            if (Number(d.maxHp) > 0) it.maxHp = Number(d.maxHp);
            ubah = true;
          }
        });
        if (ubah) g3Simpan(list);
      }
    },
    ev_mp_signal: {
      cat: "event", title: "Ev: Terima Sinyal Multiplayer",
      defData: { signalName: "MulaiRonde" },
      outputs: [{ id: "out_0", label: "Next" }]
    },
    ac_mp_broadcast: {
      cat: "action", title: "Act: Kirim Sinyal ke Semua Pemain",
      defData: { signalName: "MulaiRonde" },
      outputs: [{ id: "out_0", label: "Next" }],
      run: d => {
        const sig = String(d.signalName || "").trim();
        if (!sig) return;
        if (typeof window.kirimEventMultiplayer === "function") window.kirimEventMultiplayer("node_signal", { signalName: sig });
        picuSinyalMpLokal(sig);
      }
    }
  };
// =========================================================
// ULTIMATE STUDIO SUITE V3: LIVE WIRE DEBUGGER & MP SYNC (KOTAK 3/6)
// =========================================================
  function picuSinyalMpLokal(signalName) {
    if ((typeof modeDev !== "undefined" && modeDev) || !Array.isArray(window.daftarDialogGraph)) return;
    window.daftarDialogGraph.forEach(g => {
      if (g.aktif === false) return;
      (g.nodes || []).forEach(nd => {
        if (nd.type === "ev_mp_signal" && String((nd.data && nd.data.signalName) || "").trim() === signalName) {
          window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
        }
      });
    });
  }

  // Dengarkan sinyal Node dari pemain lain via Firebase
  let _v3MpSubPid = null;
  setInterval(() => {
    const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
    if (!pid || pid === _v3MpSubPid || typeof firebase === "undefined" || !firebase.database) return;
    _v3MpSubPid = pid;
    firebase.database().ref("social_hub_live/" + pid + "/events").on("child_added", snap => {
      const ev = snap.val();
      if (ev && ev.type === "node_signal" && ev.data && ev.data.signalName) {
        picuSinyalMpLokal(ev.data.signalName);
      }
    });
  }, 1500);

  // Update posisi objek yang di-Attach ke pemain tiap frame
  (function loopAttachObjekV3() {
    requestAnimationFrame(loopAttachObjekV3);
    if (_v3AttachedObjs.size === 0 || typeof player === "undefined") return;
    const yaw = player.rotation.y;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);

    _v3AttachedObjs.forEach((slot, obj) => {
      if (!obj || !obj.parent) { _v3AttachedObjs.delete(obj); return; }
      if (slot === "head") {
        obj.position.set(player.position.x, player.position.y + 1.85, player.position.z);
      } else if (slot === "back") {
        obj.position.set(player.position.x - fx * 0.65, player.position.y + 0.35, player.position.z - fz * 0.65);
      } else {
        obj.position.set(player.position.x + rx * 0.7 + fx * 0.5, player.position.y + 0.25, player.position.z + rz * 0.7 + fz * 0.5);
      }
      obj.rotation.y = yaw;
    });
  })();

  // Hook Eksekutor Utama + Rekam Kilatan Kabel (Live Wire Debugger)
  const _prevChainV3 = window.jalankanRantaiEkspansi;
  window.jalankanRantaiEkspansi = function (graph, fromNodeId, portId = "out_0", depth = 0) {
    if (!graph || depth > 40) return;
    const wire = graph.wires.find(w => w.fromNode === fromNodeId && w.fromPort === portId);
    if (!wire) return;

    // Tandai kabel ini menyala selama 650ms untuk Live Wire Debugger
    _v3LiveWires.set(wire.fromNode + ":" + wire.fromPort, performance.now() + 650);

    const nd = graph.nodes.find(n => n.id === wire.toNode);
    if (!nd) return;

    const spec = V3_SPECS[nd.type];
    if (spec) {
      const d = nd.data || {};
      if (spec.runAsync) {
        spec.runAsync(graph, nd);
      } else if (spec.cat === "condition") {
        let ok = false;
        try { ok = !!spec.eval(d, nd); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, ok ? "out_0" : "out_1", depth + 1);
      } else if (spec.cat === "action") {
        try { spec.run(d, nd); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
      }
      return;
    }

    if (typeof _prevChainV3 === "function") _prevChainV3(graph, fromNodeId, portId, depth);
  };
// =========================================================
// ULTIMATE STUDIO SUITE V3: DROPDOWN & PRESET TOOLBAR (KOTAK 5/6)
// =========================================================
  function pasangMenuV3DanPreset() {
    const subbar = document.querySelector("#node-logic-studio-modal .nl-subbar");
    const selEv = document.getElementById("nl-add-ev");
    const selCd = document.getElementById("nl-add-cd");
    const selAc = document.getElementById("nl-add-ac");
    if (!subbar || !selEv || !selCd || !selAc || subbar.dataset.v3Ready === "1") return;
    subbar.dataset.v3Ready = "1";

    const daftarKelompok = [
      { sel: selEv, label: "★ Multiplayer Event", keys: ["ev_mp_signal"] },
      { sel: selCd, label: "★ Flow & Fisika 3D", keys: ["fl_cooldown", "fl_flipflop", "cd_raycast_los", "cd_touch_group"] },
      { sel: selAc, label: "★ Flow, Avatar, UI 3D & MP", keys: ["fl_loop", "fl_sequence", "ac_attach_player", "ac_input_prompt", "ac_avatar_mod", "ac_avatar_equip", "ac_ui3d_hp", "ac_mp_broadcast"] }
    ];

    daftarKelompok.forEach(grp => {
      const og = document.createElement("optgroup");
      og.label = grp.label;
      grp.keys.forEach(k => {
        const sp = V3_SPECS[k];
        if (!sp) return;
        const opt = document.createElement("option");
        opt.value = k;
        opt.textContent = sp.title.replace(/^(Ev|Cek|Act|Flow):\s*/, "");
        og.appendChild(opt);
      });
      grp.sel.appendChild(og);

      grp.sel.addEventListener("change", e => {
        const sp = V3_SPECS[e.target.value];
        if (!sp) return;
        e.stopImmediatePropagation();
        const key = e.target.value;
        e.target.value = "";
        const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
        if (!g) return;
        g.nodes.push({
          id: "nd_" + Date.now() + "_" + Math.floor(Math.random() * 999),
          cat: sp.cat,
          type: key,
          x: 160 + Math.round(Math.random() * 50),
          y: 100 + Math.round(Math.random() * 50),
          data: JSON.parse(JSON.stringify(sp.defData)),
          outputs: JSON.parse(JSON.stringify(sp.outputs))
        });
        if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
        if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
      }, true);
    });

    // Dropdown Template Preset 1-Klik di Toolbar
    const selPreset = document.createElement("select");
    selPreset.className = "nl-sel";
    selPreset.style.cssText = "border-color:#facc15;color:#facc15;font-weight:700;";
    selPreset.innerHTML =
      "<option value=''>⚡ Template Siap Pakai</option>" +
      "<option value='toko'>Sistem Toko NPC ($200)</option>" +
      "<option value='pin_door'>Pintu Kode PIN (1234)</option>" +
      "<option value='gacha_box'>Mesin Gacha 3 Jalur</option>";

    selPreset.onchange = () => {
      const tpl = V3_PRESET_TEMPLATES[selPreset.value];
      selPreset.value = "";
      if (!tpl || !Array.isArray(window.daftarDialogGraph)) return;
      const uid = Date.now();
      const baru = {
        id: "graph_" + uid,
        nama: tpl.nama,
        aktif: true,
        nodes: JSON.parse(JSON.stringify(tpl.nodes)),
        wires: JSON.parse(JSON.stringify(tpl.wires))
      };
      window.daftarDialogGraph.push(baru);
      window.dialogGraphAktifId = baru.id;
      if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
      if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
    };
    subbar.appendChild(selPreset);
  }
// =========================================================
// ULTIMATE STUDIO SUITE V3: INSPECTOR OTOMATIS (KOTAK 6/6)
// =========================================================
  const V3_FIELD_LABELS = {
    count: ["Jumlah Pengulangan (1-50)", "number"],
    delayMs: ["Jeda Antar Putaran (ms)", "number"],
    idxVar: ["Simpan Urutan ke SceneVar", "text"],
    sec: ["Durasi Cooldown (detik)", "number"],
    observer: ["Nama NPC / Objek Pengamat", "target"],
    maxDist: ["Jarak Pandang Maks (m)", "number"],
    filterType: ["Deteksi Berdasarkan", "sel", [["folder", "Folder Outliner"], ["tag", "Tag Properties"]]],
    value: ["Nama Folder / Tag", "text"],
    targetName: ["Nama Objek 3D", "target"],
    mode: ["Aksi Tempel", "sel", [["attach", "Tempel ke Pemain"], ["detach", "Lepaskan"]]],
    slot: ["Posisi Tempel", "sel", [["handR", "Tangan Kanan"], ["head", "Kepala / Topi"], ["back", "Punggung"]]],
    title: ["Judul Popup Input", "text"],
    varName: ["Simpan Jawaban ke SceneVar", "text"],
    expected: ["Jawaban / PIN Benar (kosong=bebas)", "text"],
    part: ["Bagian Tubuh", "sel", [["all", "Seluruh Tubuh"], ["torso", "Baju (Torso)"], ["head", "Kepala"], ["armL", "Tangan Kiri"], ["armR", "Tangan Kanan"], ["legL", "Kaki Kiri"], ["legR", "Kaki Kanan"]]],
    color: ["Warna Baru", "color"],
    scaleH: ["Skala Tinggi (1.0 = Normal)", "number"],
    scaleW: ["Skala Lebar (1.0 = Normal)", "number"],
    itemId: ["ID Aksesori (hat_crown / back_wings / None)", "text"],
    teksMatch: ["Cari Teks / ID UI 3D", "text"],
    newText: ["Teks Baru UI 3D", "text"],
    hpVal: ["Nilai HP Sekarang", "number"],
    maxHp: ["Nilai Max HP", "number"],
    signalName: ["Nama Sinyal Multiplayer", "text"]
  };

  document.addEventListener("click", e => {
    const card = e.target.closest(".nl-card");
    if (!card || e.target.closest("[data-del-nd]")) return;
    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    const nd = g && g.nodes.find(n => n.id === card.dataset.nodeId);
    const sp = nd && V3_SPECS[nd.type];
    if (!sp) return;

    setTimeout(() => {
      const box = document.getElementById("nl-inspector");
      if (!box) return;
      if (!nd.data) nd.data = JSON.parse(JSON.stringify(sp.defData));
      const d = nd.data;

      const h = card.querySelector(".nl-chead span");
      if (h) h.textContent = sp.title;
      box.innerHTML = "<b style='color:#facc15;'>" + sp.title + "</b>";

      const keys = Object.keys(sp.defData);
      if (keys.length === 0) {
        box.innerHTML += "<div style='color:#94a3b8;font-size:11px;'>Node ini langsung aktif tanpa parameter.</div>";
        return;
      }

      const daftarTarget = Array.of();
      if (typeof daftarNpcPlot !== "undefined") daftarNpcPlot.forEach(n => { if (n.nama) daftarTarget.push(n.nama); });
      if (typeof semuaObjekKota !== "undefined") semuaObjekKota.forEach(m => {
        const nm = m.userData.namaCustom || m.userData.jenis;
        if (nm && !daftarTarget.includes(nm)) daftarTarget.push(nm);
      });

      keys.forEach(key => {
        const meta = V3_FIELD_LABELS[key] || [key, "text"];
        const [label, tipe, opts] = meta;
        const wrap = document.createElement("label");
        wrap.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
        wrap.innerHTML = "<span>" + label + "</span>";

        const simpan = val => {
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
            op.value = o.at(0); op.textContent = o.at(1);
            if (String(d[key]) === String(o.at(0))) op.selected = true;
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

          if (tipe === "target" && daftarTarget.length > 0) {
            const pick = document.createElement("select");
            pick.style.cssText = "margin:2px 0 0 0;padding:2px 4px;font-size:10px;background:#1e293b;color:#38bdf8;";
            pick.innerHTML = "<option value=''>-- Pilih Cepat --</option>" + daftarTarget.map(nm => "<option value='" + nm + "'>" + nm + "</option>").join("");
            pick.onchange = ev => { if (ev.target.value) { inp.value = ev.target.value; simpan(ev.target.value); } };
            wrap.appendChild(pick);
          }
        }
        box.appendChild(wrap);
      });
    }, 15);
  }, true);

  setInterval(() => {
    const modal = document.getElementById("node-logic-studio-modal");
    if (modal && getComputedStyle(modal).display !== "none") pasangMenuV3DanPreset();
  }, 300);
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
// =========================================================
// MEGA-PACK NODE ENGINE: RIBUAN CONDITION & ACTION (KOTAK 1/4)
// Tempel paling bawah di file Node & Event Studio
// =========================================================
(function initMegaNodeMatrixPack() {
  const MEGA_SPECS = {};

  function cariEntitasMega(nama) {
    if (!nama) return null;
    const clean = String(nama).trim();
    if (clean.toLowerCase() === "player" && typeof player !== "undefined") return player;
    if (typeof daftarNpcPlot !== "undefined") {
      const npc = daftarNpcPlot.find(n => n.nama === clean || n.id === clean);
      if (npc && npc.mesh) return npc.mesh;
    }
    if (typeof semuaObjekKota !== "undefined") {
      return semuaObjekKota.find(m => (m.userData.namaCustom || m.userData.jenis) === clean) || null;
    }
    return null;
  }

  const COND_GROUPS = [
    {
      cat: "Player & Fisika",
      items: [
        { id: "c_is_grounded", title: "Cek: Pemain di Tanah", fields: [], eval: () => typeof diTanah !== "undefined" && !!diTanah },
        { id: "c_is_airborne", title: "Cek: Pemain Melompat/Udara", fields: [], eval: () => typeof diTanah !== "undefined" && !diTanah },
        { id: "c_is_driving", title: "Cek: Sedang Mengemudi", fields: [], eval: () => (typeof mengemudiRakitan !== "undefined" && mengemudiRakitan) || (typeof diDalamMobil !== "undefined" && diDalamMobil) },
        { id: "c_is_jetpack", title: "Cek: Jetpack Aktif", fields: [], eval: () => typeof jetpackAktif !== "undefined" && !!jetpackAktif },
        { id: "c_is_fp", title: "Cek: Kamera First-Person", fields: [], eval: () => typeof modeFirstPerson !== "undefined" && !!modeFirstPerson },
        { id: "c_player_y", title: "Cek: Ketinggian Pemain (Y)", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Tinggi Y", "val", "number"]], eval: d => typeof player !== "undefined" && (d.op === ">=" ? player.position.y >= d.val : player.position.y <= d.val) },
        { id: "c_player_x", title: "Cek: Koordinat X Pemain", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Nilai X", "val", "number"]], eval: d => typeof player !== "undefined" && (d.op === ">=" ? player.position.x >= d.val : player.position.x <= d.val) },
        { id: "c_player_z", title: "Cek: Koordinat Z Pemain", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Nilai Z", "val", "number"]], eval: d => typeof player !== "undefined" && (d.op === ">=" ? player.position.z >= d.val : player.position.z <= d.val) },
        { id: "c_in_box_area", title: "Cek: Pemain di Dalam Zona Kotak", fields: [["Pusat X", "cx", "number"], ["Pusat Z", "cz", "number"], ["Radius Kotak", "rad", "number"]], eval: d => typeof player !== "undefined" && Math.abs(player.position.x - d.cx) <= d.rad && Math.abs(player.position.z - d.cz) <= d.rad },
        { id: "c_stamina", title: "Cek: Stamina Pemain", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Nilai", "val", "number"]], eval: d => typeof staminaPemain !== "undefined" && (d.op === ">=" ? staminaPemain >= d.val : staminaPemain <= d.val) },
        { id: "c_wanted", title: "Cek: Wanted Level", fields: [["Op", "op", "sel", [[">=", ">="], ["==", "=="]]], ["Bintang", "val", "number"]], eval: d => typeof wantedLevel !== "undefined" && (d.op === ">=" ? wantedLevel >= d.val : wantedLevel == d.val) },
        { id: "c_holding_tool", title: "Cek: Memegang Tool Aktif", fields: [["Nama Tool (kosong=apa saja)", "nama", "text"]], eval: d => typeof toolDipakaiAktif !== "undefined" && !!toolDipakaiAktif && (!d.nama || toolDipakaiAktif.nama === d.nama) }
      ]
    },
    {
      cat: "Objek, NPC & Dunia",
      items: [
        { id: "c_obj_exists", title: "Cek: Objek/NPC Ada di Plot", fields: [["Nama Target", "target", "target"]], eval: d => !!cariEntitasMega(d.target) },
        { id: "c_obj_touch", title: "Cek: Pemain Menyentuh Objek", fields: [["Nama Objek", "target", "target"]], eval: d => { const o = cariEntitasMega(d.target); if (!o || typeof player === "undefined") return false; return new THREE.Box3().setFromObject(o).expandByScalar(0.65).containsPoint(player.position); } },
        { id: "c_obj_dist_obj", title: "Cek: Jarak Antar 2 Objek", fields: [["Objek A", "objA", "target"], ["Objek B", "objB", "target"], ["Jarak <=", "dist", "number"]], eval: d => { const a = cariEntitasMega(d.objA), b = cariEntitasMega(d.objB); return !!(a && b && a.position.distanceTo(b.position) <= d.dist); } },
        { id: "c_obj_y", title: "Cek: Posisi Y Objek", fields: [["Nama Objek", "target", "target"], ["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Nilai Y", "val", "number"]], eval: d => { const o = cariEntitasMega(d.target); return !!o && (d.op === ">=" ? o.position.y >= d.val : o.position.y <= d.val); } },
        { id: "c_obj_scale", title: "Cek: Ukuran Scale X Objek", fields: [["Nama Objek", "target", "target"], ["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Skala", "val", "number"]], eval: d => { const o = cariEntitasMega(d.target); return !!o && (d.op === ">=" ? o.scale.x >= d.val : o.scale.x <= d.val); } },
        { id: "c_obj_color", title: "Cek: Warna Objek Sama", fields: [["Nama Objek", "target", "target"], ["Warna Hex", "hex", "color"]], eval: d => { const o = cariEntitasMega(d.target); return !!(o && o.material && ("#" + o.material.color.getHexString()).toLowerCase() === String(d.hex).toLowerCase()); } },
        { id: "c_obj_var", title: "Cek: Variabel Internal Objek", fields: [["Nama Objek", "target", "target"], ["Nama Var", "vname", "text"], ["Nilai", "val", "text"]], eval: d => { const o = cariEntitasMega(d.target); return !!(o && o.userData && o.userData.objVars && String(o.userData.objVars[d.vname]) === String(d.val)); } },
        { id: "c_obj_count", title: "Cek: Total Blok di Plot", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Jumlah", "val", "number"]], eval: d => typeof semuaObjekKota !== "undefined" && (d.op === ">=" ? semuaObjekKota.length >= d.val : semuaObjekKota.length <= d.val) },
        { id: "c_npc_count", title: "Cek: Total NPC di Plot", fields: [["Op", "op", "sel", [[">=", ">="], ["==", "=="]]], ["Jumlah", "val", "number"]], eval: d => typeof daftarNpcPlot !== "undefined" && (d.op === ">=" ? daftarNpcPlot.length >= d.val : daftarNpcPlot.length == d.val) },
        { id: "c_is_raining", title: "Cek: Sedang Hujan", fields: [], eval: () => typeof hujanAktif !== "undefined" && !!hujanAktif },
        { id: "c_anim_playing", title: "Cek: Animasi Sedang Diputar", fields: [], eval: () => typeof animPlay !== "undefined" && !!animPlay },
        { id: "c_veh_hp", title: "Cek: HP Kendaraan Aktif", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["HP", "val", "number"]], eval: d => typeof rakitanAktif !== "undefined" && !!rakitanAktif && (d.op === ">=" ? rakitanAktif.hp >= d.val : rakitanAktif.hp <= d.val) },
        { id: "c_veh_speed", title: "Cek: Kecepatan Kendaraan", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Speed", "val", "number"]], eval: d => typeof rakitanAktif !== "undefined" && !!rakitanAktif && (d.op === ">=" ? Math.abs(rakitanAktif.speedSigned) >= d.val : Math.abs(rakitanAktif.speedSigned) <= d.val) },
        { id: "c_key_held", title: "Cek: Tombol Keyboard Ditahan", fields: [["Kode Tombol (ShiftLeft, KeyW)", "code", "text"]], eval: d => typeof keys !== "undefined" && !!keys[d.code] },
        { id: "c_str_contains", title: "Cek: Teks Variabel Mengandung", fields: [["Nama SceneVar", "vname", "text"], ["Kata Kunci", "sub", "text"]], eval: d => typeof sceneVars !== "undefined" && String(sceneVars[d.vname] || "").includes(String(d.sub || "")) },
        { id: "c_mod_even", title: "Cek: Angka Variabel Genap", fields: [["Nama SceneVar", "vname", "text"]], eval: d => typeof sceneVars !== "undefined" && (Number(sceneVars[d.vname]) || 0) % 2 === 0 }
      ]
    }
  ];
// =========================================================
// MEGA-PACK NODE ENGINE: KOTAK 2A (ACTION TRANSFORM & FISIKA)
// =========================================================
  const ACT_GROUPS = [
    {
      cat: "Transform & Fisika",
      items: [
        { id: "a_look_at_player", title: "Act: Objek Menghadap Pemain", fields: [["Nama Objek/NPC", "target", "target"]], run: d => { const o = cariEntitasMega(d.target); if (o && typeof player !== "undefined") o.lookAt(player.position.x, o.position.y, player.position.z); } },
        { id: "a_move_toward", title: "Act: Objek Bergerak ke Pemain", fields: [["Nama Objek/NPC", "target", "target"], ["Kecepatan", "spd", "number"]], run: d => { const o = cariEntitasMega(d.target); if (o && typeof player !== "undefined") { const dir = player.position.clone().sub(o.position).setY(0); if (dir.length() > 0.5) o.position.addScaledVector(dir.normalize(), Number(d.spd) || 0.5); } } },
        { id: "a_push_obj", title: "Act: Lontarkan / Dorong Objek", fields: [["Nama Objek", "target", "target"], ["Dorong X", "vx", "number"], ["Dorong Y", "vy", "number"], ["Dorong Z", "vz", "number"]], run: d => { const o = cariEntitasMega(d.target); if (o) { o.userData.anchored = false; o.userData.velX = Number(d.vx) || 0; o.userData.velY = Number(d.vy) || 0.6; o.userData.velZ = Number(d.vz) || 0; } } },
        { id: "a_snap_ground", title: "Act: Turunkan Objek ke Tanah", fields: [["Nama Objek", "target", "target"]], run: d => { const o = cariEntitasMega(d.target); if (o) { const b = new THREE.Box3().setFromObject(o); o.position.y -= b.min.y; } } },
        { id: "a_copy_pos", title: "Act: Pindah Objek A ke Objek B", fields: [["Objek Dipindah", "objA", "target"], ["Objek Tujuan", "objB", "target"], ["Offset Y", "oy", "number"]], run: d => { const a = cariEntitasMega(d.objA), b = cariEntitasMega(d.objB); if (a && b) a.position.set(b.position.x, b.position.y + (Number(d.oy) || 0), b.position.z); } },
        { id: "a_clone_obj", title: "Act: Duplikat / Kloning Objek", fields: [["Nama Objek Asli", "target", "target"], ["Geser X", "dx", "number"], ["Geser Z", "dz", "number"]], run: d => { const o = cariEntitasMega(d.target); if (o && typeof taruhObjek === "function") taruhObjek(o.userData.jenis, o.position.x + (Number(d.dx) || 2), o.position.z + (Number(d.dz) || 0), { y: o.position.y, warna: "#" + o.material.color.getHexString(), sx: o.scale.x, sy: o.scale.y, sz: o.scale.z, anchored: !!o.userData.anchored }); } },
        { id: "a_destroy_obj", title: "Act: Hapus Objek dari Scene", fields: [["Nama Objek", "target", "target"]], run: d => { const o = cariEntitasMega(d.target); if (o && typeof scene !== "undefined") { scene.remove(o); const i = semuaObjekKota.indexOf(o); if (i > -1) semuaObjekKota.splice(i, 1); } } },
        { id: "a_set_anchor", title: "Act: Ubah Anchor / Collision", fields: [["Nama Objek", "target", "target"], ["Anchored", "anc", "sel", [["true", "Diam (Anchor)"], ["false", "Jatuh (Un-Anchor)"]]], ["Collision", "col", "sel", [["true", "Solid (Tabrak)"], ["false", "Tembus (No-Collide)"]]]], run: d => { const o = cariEntitasMega(d.target); if (o) { o.userData.anchored = d.anc === "true"; o.userData.collision = d.col === "true"; } } },
        { id: "a_set_mat", title: "Act: Ubah Material & Transparansi", fields: [["Nama Objek", "target", "target"], ["Material", "mat", "sel", [["plastic", "Plastic"], ["neon", "Neon"], ["glass", "Glass"], ["metal", "Metal"], ["wood", "Wood"], ["lava", "Lava"], ["hologram", "Hologram"]]], ["Opacity (0.1-1)", "op", "number"]], run: d => { const o = cariEntitasMega(d.target); if (o && typeof terapkanTipeMaterial === "function") { terapkanTipeMaterial(o, d.mat); const a = Math.max(0.1, Math.min(1, Number(d.op) || 1)); if (a < 1) { o.material.transparent = true; o.material.opacity = a; } } } },
        { id: "a_orbit_obj", title: "Act: Putar Mengorbit Titik", fields: [["Nama Objek", "target", "target"], ["Pusat X", "cx", "number"], ["Pusat Z", "cz", "number"], ["Sudut (Deg)", "deg", "number"]], run: d => { const o = cariEntitasMega(d.target); if (o) { const rad = (Number(d.deg) || 15) * Math.PI / 180; const dx = o.position.x - d.cx, dz = o.position.z - d.cz; o.position.x = d.cx + dx * Math.cos(rad) - dz * Math.sin(rad); o.position.z = d.cz + dx * Math.sin(rad) + dz * Math.cos(rad); } } }
      ]
    },
// =========================================================
// MEGA-PACK NODE ENGINE: KOTAK 2B (ACTION PLAYER, UI & KAMUS)
// =========================================================
    {
      cat: "Player, Kamera & NPC",
      items: [
        { id: "a_player_jump", title: "Act: Lontarkan Pemain ke Atas", fields: [["Kekuatan Lompat", "pow", "number"]], run: d => { if (typeof velY !== "undefined") { velY = Number(d.pow) || 0.65; diTanah = false; } } },
        { id: "a_player_dash", title: "Act: Dorong Pemain Maju", fields: [["Jarak Maju (m)", "dist", "number"]], run: d => { if (typeof player !== "undefined" && typeof camYaw !== "undefined") { player.position.x -= Math.sin(camYaw) * (Number(d.dist) || 5); player.position.z -= Math.cos(camYaw) * (Number(d.dist) || 5); } } },
        { id: "a_set_checkpoint", title: "Act: Set Checkpoint Respawn", fields: [["Koordinat X", "x", "number"], ["Koordinat Y", "y", "number"], ["Koordinat Z", "z", "number"]], run: d => { if (typeof titikCheckpointAktif !== "undefined") titikCheckpointAktif = new THREE.Vector3(Number(d.x) || 0, Number(d.y) || 2, Number(d.z) || 0); } },
        { id: "a_respawn_player", title: "Act: Respawn Pemain ke Checkpoint", fields: Array.of(), run: () => { if (typeof player !== "undefined") { if (typeof titikCheckpointAktif !== "undefined" && titikCheckpointAktif) player.position.copy(titikCheckpointAktif); else player.position.set(0, 2, 0); if (typeof velY !== "undefined") velY = 0; } } },
        { id: "a_toggle_jetpack", title: "Act: Aktif/Matikan Jetpack", fields: [["Status", "st", "sel", [["true", "Aktifkan"], ["false", "Matikan"], ["toggle", "Toggle"]]]], run: d => { if (typeof jetpackAktif !== "undefined") jetpackAktif = d.st === "toggle" ? !jetpackAktif : (d.st === "true"); } },
        { id: "a_cam_fov", title: "Act: Ubah Zoom / FOV Kamera", fields: [["FOV (45-110)", "fov", "number"]], run: d => { if (typeof camera !== "undefined") { camera.fov = Math.max(45, Math.min(110, Number(d.fov) || 75)); camera.updateProjectionMatrix(); } } },
        { id: "a_cam_mode", title: "Act: Ganti Kamera 1st / 3rd Person", fields: [["Mode", "m", "sel", [["fp", "First Person"], ["tp", "Third Person"]]]], run: d => { if (typeof modeFirstPerson !== "undefined") { modeFirstPerson = d.m === "fp"; if (typeof player !== "undefined") player.visible = !modeFirstPerson; } } },
        { id: "a_view_cctv", title: "Act: Intip Kamera CCTV", fields: [["Nama Objek CCTV", "target", "target"]], run: d => { if (typeof window.lihatCCTV === "function") window.lihatCCTV(d.target); } },
        { id: "a_exit_cctv", title: "Act: Keluar dari Kamera CCTV", fields: Array.of(), run: () => { if (typeof window.keluarCCTV === "function") window.keluarCCTV(); } },
        { id: "a_npc_behavior", title: "Act: Ubah Perilaku AI NPC", fields: [["Nama NPC", "target", "target"], ["Perilaku", "ai", "sel", [["diam", "Diam"], ["patroli", "Patroli Acak"], ["follow", "Ikuti Pemain"], ["ghost", "Hantu Mengejar"]]]], run: d => { if (typeof daftarNpcPlot !== "undefined") { const n = daftarNpcPlot.find(x => x.nama === d.target); if (n) n.perilaku = d.ai; } } },
        { id: "a_npc_say", title: "Act: NPC Bicara (Balon Teks)", fields: [["Nama NPC", "target", "target"], ["Pesan", "msg", "text"]], run: d => { if (typeof daftarNpcPlot !== "undefined") { const n = daftarNpcPlot.find(x => x.nama === d.target); if (n) n.dialog = d.msg; } } },
        { id: "a_spawn_npc_crowd", title: "Act: Spawn NPC Massal", fields: [["Jumlah (1-20)", "jml", "number"]], run: d => { if (typeof spawnNpcMassal === "function") spawnNpcMassal(Math.min(20, Number(d.jml) || 3)); } },
        { id: "a_clear_npc_crowd", title: "Act: Hapus Semua NPC Massal", fields: Array.of(), run: () => { if (typeof hapusSemuaNpc === "function") hapusSemuaNpc(); } }
      ]
    },
    {
      cat: "UI, Audio, FX & Sistem",
      items: [
        { id: "a_ui_text", title: "Act: Ubah Teks Elemen UI", fields: [["Nama ID UI", "ui", "ui"], ["Teks Baru", "txt", "text"]], run: d => { if (typeof daftarGuiElements !== "undefined") { const g = daftarGuiElements.find(x => x.nama === d.ui); if (g) { g.teks = d.txt; if (typeof renderSemuaGuiDiLayar === "function") renderSemuaGuiDiLayar(); } } } },
        { id: "a_ui_color", title: "Act: Ubah Warna Latar UI", fields: [["Nama ID UI", "ui", "ui"], ["Warna", "col", "color"]], run: d => { if (typeof daftarGuiElements !== "undefined") { const g = daftarGuiElements.find(x => x.nama === d.ui); if (g) { g.bg = d.col; if (typeof renderSemuaGuiDiLayar === "function") renderSemuaGuiDiLayar(); } } } },
        { id: "a_ui_move", title: "Act: Pindah Posisi Elemen UI", fields: [["Nama ID UI", "ui", "ui"], ["X", "x", "number"], ["Y", "y", "number"]], run: d => { if (typeof daftarGuiElements !== "undefined") { const g = daftarGuiElements.find(x => x.nama === d.ui); if (g) { g.x = Number(d.x) || 0; g.y = Number(d.y) || 0; if (typeof renderSemuaGuiDiLayar === "function") renderSemuaGuiDiLayar(); } } } },
        { id: "a_play_melody", title: "Act: Putar Nada Musik Synth", fields: [["Frekuensi Hz", "hz", "number"], ["Durasi (s)", "dur", "number"], ["Gelombang", "wave", "sel", [["sine", "Sine (Lembut)"], ["triangle", "Triangle"], ["sawtooth", "Sawtooth"], ["square", "Square (Retro)"]]]], run: d => { if (typeof bunyiSynth === "function") bunyiSynth(Number(d.hz) || 520, Number(d.dur) || 0.25, d.wave || "sine", 0.08); } },
        { id: "a_stop_anim", title: "Act: Hentikan Animasi Aktif", fields: Array.of(), run: () => { if (typeof window.stopAnim === "function") window.stopAnim(); } },
        { id: "a_repair_veh", title: "Act: Perbaiki Kendaraan Aktif", fields: Array.of(), run: () => { if (typeof window.perbaikiKendaraanAktif === "function") window.perbaikiKendaraanAktif(); } },
        { id: "a_launch_veh", title: "Act: Launch / Kembalikan Rakitan", fields: Array.of(), run: () => { if (typeof launchRakitan === "function") launchRakitan(); } },
        { id: "a_var_random", title: "Act: Isi Variabel Angka Acak", fields: [["Nama SceneVar", "vname", "text"], ["Min", "min", "number"], ["Max", "max", "number"]], run: d => { if (typeof sceneVars !== "undefined" && d.vname) { sceneVars[d.vname] = Math.floor(Math.random() * (Number(d.max) - Number(d.min) + 1)) + Number(d.min); if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true); } } },
        { id: "a_var_math", title: "Act: Operasi Matematika Variabel", fields: [["Nama SceneVar", "vname", "text"], ["Operasi", "op", "sel", [["mul", "Kali (*)"], ["div", "Bagi (/)"], ["round", "Bulatkan"]]], ["Angka", "num", "number"]], run: d => { if (typeof sceneVars !== "undefined" && d.vname) { const cur = Number(sceneVars[d.vname]) || 0; sceneVars[d.vname] = d.op === "mul" ? cur * d.num : (d.op === "div" ? cur / (d.num || 1) : Math.round(cur)); if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true); } } },
        { id: "a_obj_var_set", title: "Act: Set Variabel Internal Objek", fields: [["Nama Objek", "target", "target"], ["Nama Var", "vname", "text"], ["Nilai", "val", "text"]], run: d => { const o = cariEntitasMega(d.target); if (o) { if (!o.userData.objVars) o.userData.objVars = {}; o.userData.objVars[d.vname] = d.val; } } },
        { id: "a_run_plugin", title: "Act: Jalankan Plugin Terpasang", fields: [["Nama Plugin", "plg", "text"]], run: d => { if (typeof daftarPluginLokal !== "undefined" && typeof jalankanPluginPlot === "function") { const p = daftarPluginLokal.find(x => x.nama === d.plg); if (p) jalankanPluginPlot(p.id); } } },
        { id: "a_console_log", title: "Act: Tulis Log ke Console (/)", fields: [["Pesan Log", "msg", "text"]], run: d => { if (typeof tulisLogConsole === "function") tulisLogConsole("[Node] " + d.msg); } },
        { id: "a_js_custom", title: "Act: Jalankan Baris JS Kustom", fields: [["Kode JS", "code", "text"]], run: d => { try { new Function("player", "scene", "sceneVars", "globalVars", d.code)(typeof player !== "undefined" ? player : null, typeof scene !== "undefined" ? scene : null, typeof sceneVars !== "undefined" ? sceneVars : {}, typeof globalVars !== "undefined" ? globalVars : {}); } catch (e) {} } }
      ]
    }
  ];

  COND_GROUPS.forEach(grp => {
    grp.items.forEach(it => {
      const defData = {};
      it.fields.forEach(f => { defData[f.at(1)] = f.at(2) === "number" ? 0 : (f.at(2) === "color" ? "#38bdf8" : (f.at(2) === "sel" ? f.at(3).at(0).at(0) : "")); });
      MEGA_SPECS[it.id] = { cat: "condition", group: grp.cat, title: it.title, fields: it.fields, defData, eval: it.eval, outputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] };
    });
  });

  ACT_GROUPS.forEach(grp => {
    grp.items.forEach(it => {
      const defData = {};
      it.fields.forEach(f => { defData[f.at(1)] = f.at(2) === "number" ? 1 : (f.at(2) === "color" ? "#38bdf8" : (f.at(2) === "sel" ? f.at(3).at(0).at(0) : "")); });
      MEGA_SPECS[it.id] = { cat: "action", group: grp.cat, title: it.title, fields: it.fields, defData, run: it.run, outputs: [{ id: "out_0", label: "Next" }] };
    });
  });
// =========================================================
// MEGA-PACK NODE ENGINE: KOTAK 3A (EKSEKUTOR & DROPDOWN)
// =========================================================
  const _prevEkspansi = window.jalankanRantaiEkspansi;
  window.jalankanRantaiEkspansi = function (graph, fromNodeId, portId = "out_0", depth = 0) {
    if (!graph || depth > 35) return;
    const wire = graph.wires.find(w => w.fromNode === fromNodeId && w.fromPort === portId);
    if (!wire) return;
    const nd = graph.nodes.find(n => n.id === wire.toNode);
    if (!nd) return;

    const spec = MEGA_SPECS[nd.type];
    if (spec) {
      const d = nd.data || {};
      if (spec.cat === "condition") {
        let hasil = false;
        try { hasil = !!spec.eval(d); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, hasil ? "out_0" : "out_1", depth + 1);
      } else if (spec.cat === "action") {
        try { spec.run(d); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
      }
      return;
    }

    if (typeof _prevEkspansi === "function") {
      _prevEkspansi(graph, fromNodeId, portId, depth);
    }
  };

  function pasangMegaDropdownDanSearch() {
    const subbar = document.querySelector("#node-logic-studio-modal .nl-subbar");
    const selCd = document.getElementById("nl-add-cd");
    const selAc = document.getElementById("nl-add-ac");
    if (!subbar || !selCd || !selAc || subbar.dataset.megaReady === "1") return;
    subbar.dataset.megaReady = "1";

    COND_GROUPS.forEach(grp => {
      const og = document.createElement("optgroup");
      og.label = "★ " + grp.cat;
      grp.items.forEach(it => {
        const opt = document.createElement("option");
        opt.value = it.id;
        opt.textContent = it.title.replace("Cek: ", "");
        og.appendChild(opt);
      });
      selCd.appendChild(og);
    });

    ACT_GROUPS.forEach(grp => {
      const og = document.createElement("optgroup");
      og.label = "★ " + grp.cat;
      grp.items.forEach(it => {
        const opt = document.createElement("option");
        opt.value = it.id;
        opt.textContent = it.title.replace("Act: ", "");
        og.appendChild(opt);
      });
      selAc.appendChild(og);
    });
// =========================================================
// MEGA-PACK NODE ENGINE: KOTAK 3B (SPAWN NODE & SEARCH BAR)
// =========================================================
    [selCd, selAc].forEach(sel => {
      sel.addEventListener("change", e => {
        const spec = MEGA_SPECS[e.target.value];
        if (!spec) return;
        e.stopImmediatePropagation();
        const key = e.target.value;
        e.target.value = "";
        const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
        if (!g) return;
        g.nodes.push({
          id: "nd_" + Date.now() + "_" + Math.floor(Math.random() * 999),
          cat: spec.cat,
          type: key,
          x: 180 + Math.round(Math.random() * 50),
          y: 110 + Math.round(Math.random() * 50),
          data: JSON.parse(JSON.stringify(spec.defData)),
          outputs: JSON.parse(JSON.stringify(spec.outputs))
        });
        if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
        if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
      }, true);
    });

    const searchInp = document.createElement("input");
    searchInp.type = "text";
    searchInp.placeholder = "🔍 Cari fitur node...";
    searchInp.style.cssText = "width:140px!important;margin:0!important;padding:4px 8px!important;font-size:11px;background:#1e293b;color:#38bdf8;border:1px solid #38bdf8;border-radius:6px;";
    searchInp.oninput = () => {
      const q = searchInp.value.toLowerCase().trim();
      [selCd, selAc].forEach(sel => {
        sel.querySelectorAll("option").forEach(opt => {
          if (!opt.value) return;
          opt.hidden = !!q && !opt.textContent.toLowerCase().includes(q);
        });
      });
    };
    subbar.insertBefore(searchInp, subbar.firstChild);
  }
// =========================================================
// MEGA-PACK NODE ENGINE: KOTAK 4A (INSPECTOR BAGIAN ATAS)
// =========================================================
  document.addEventListener("click", e => {
    const card = e.target.closest(".nl-card");
    if (!card || e.target.closest("[data-del-nd]")) return;
    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    const nd = g && g.nodes.find(n => n.id === card.dataset.nodeId);
    const spec = nd && MEGA_SPECS[nd.type];
    if (!spec) return;

    setTimeout(() => {
      const box = document.getElementById("nl-inspector");
      if (!box) return;
      if (!nd.data) nd.data = JSON.parse(JSON.stringify(spec.defData));
      const d = nd.data;

      const h = card.querySelector(".nl-chead span");
      if (h) h.textContent = spec.title;
      box.innerHTML = "<b style='color:#facc15;'>" + spec.title + "</b>";

      if (spec.fields.length === 0) {
        box.innerHTML += "<div style='color:#94a3b8;font-size:11px;'>Node ini bekerja otomatis tanpa parameter tambahan.</div>";
        return;
      }

      const daftarTarget = Array.of();
      if (typeof daftarNpcPlot !== "undefined") daftarNpcPlot.forEach(n => { if (n.nama) daftarTarget.push(n.nama); });
      if (typeof semuaObjekKota !== "undefined") semuaObjekKota.forEach(m => {
        const nm = m.userData.namaCustom || m.userData.jenis;
        if (nm && !daftarTarget.includes(nm)) daftarTarget.push(nm);
      });
      const daftarUI = typeof daftarGuiElements !== "undefined" ? daftarGuiElements.map(x => x.nama).filter(Boolean) : Array.of();
// =========================================================
// MEGA-PACK NODE ENGINE: KOTAK 4B (INSPECTOR BAWAH & PENUTUP)
// =========================================================
      spec.fields.forEach(f => {
        const [label, key, tipe, opts] = f;
        const wrap = document.createElement("label");
        wrap.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
        wrap.innerHTML = "<span>" + label + "</span>";

        const simpan = val => {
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
            op.value = o.at(0);
            op.textContent = o.at(1);
            if (String(d[key]) === String(o.at(0))) op.selected = true;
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
              pick.innerHTML = "<option value=''>-- Pilih Cepat --</option>" + list.map(nm => "<option value='" + nm + "'>" + nm + "</option>").join("");
              pick.onchange = ev => { if (ev.target.value) { inp.value = ev.target.value; simpan(ev.target.value); } };
              wrap.appendChild(pick);
            }
          }
        }
        box.appendChild(wrap);
      });
    }, 15);
  }, true);

  setInterval(() => {
    const modal = document.getElementById("node-logic-studio-modal");
    if (modal && getComputedStyle(modal).display !== "none") {
      pasangMegaDropdownDanSearch();
    }
  }, 300);
})();
// =========================================================
// EXPANSION PACK V2: 48 EVENT, CONDITION & ACTION (KOTAK 1/6)
// Tempel paling bawah di file Node & Event Studio
// =========================================================
(function initNodeExpansionV2() {
  const V2_EVENTS = [
    { id: "ev_on_shoot", title: "Ev: Saat Menembak Senjata", fields: [] },
    { id: "ev_on_tool_use", title: "Ev: Saat Mengayun Tool", fields: [["Nama Tool (kosong=semua)", "toolName", "text"]] },
    { id: "ev_on_chat_cmd", title: "Ev: Saat Ketik Kata di Chat", fields: [["Kata Kunci / Perintah", "keyword", "text"]] },
    { id: "ev_on_jump", title: "Ev: Saat Pemain Melompat", fields: [] },
    { id: "ev_on_zone_exit", title: "Ev: Saat Keluar Zona Kotak", fields: [["Pusat X", "cx", "number"], ["Pusat Z", "cz", "number"], ["Radius", "rad", "number"]] },
    { id: "ev_on_money_change", title: "Ev: Saat Saldo Uang Berubah", fields: [] },
    { id: "ev_on_var_change", title: "Ev: Saat SceneVar Berubah", fields: [["Nama SceneVar", "vname", "text"]] },
    { id: "ev_on_veh_break", title: "Ev: Saat Kendaraan Rusak", fields: [] },
    { id: "ev_on_horn_harpoon", title: "Ev: Saat Tekan H (Harpoon/Klakson)", fields: [] },
    { id: "ev_on_orientation", title: "Ev: Saat Layar HP Diputar", fields: [] },
    { id: "ev_on_countdown_end", title: "Ev: Saat Countdown Selesai", fields: [] },
    { id: "ev_on_night_time", title: "Ev: Saat Atmosfer Malam", fields: [] }
  ];

  const V2_CONDS = [
    { id: "cd_is_moving", title: "Cek: Pemain Sedang Berjalan", fields: [], eval: () => typeof keys !== "undefined" && !!(keys["KeyW"] || keys["KeyA"] || keys["KeyS"] || keys["KeyD"]) },
    { id: "cd_in_car_std", title: "Cek: Mengemudi Mobil Standar", fields: [], eval: () => typeof diDalamMobil !== "undefined" && !!diDalamMobil },
    { id: "cd_in_rakitan", title: "Cek: Mengemudi Rakitan", fields: [], eval: () => typeof mengemudiRakitan !== "undefined" && !!mengemudiRakitan },
    { id: "cd_is_driver", title: "Cek: Duduk Sebagai Sopir", fields: [], eval: () => typeof adalahSopirRakitan !== "undefined" && !!adalahSopirRakitan },
    { id: "cd_harpoon_hooked", title: "Cek: Harpoon Sedang Mengait", fields: [], eval: () => typeof kaitHarpoonAktif !== "undefined" && kaitHarpoonAktif.length > 0 },
    { id: "cd_magnet_on", title: "Cek: Magnet Kendaraan Aktif", fields: [], eval: () => typeof magnetAktif !== "undefined" && !!magnetAktif },
    { id: "cd_flashlight_on", title: "Cek: Senter Tool Menyala", fields: [], eval: () => typeof lampuSenterTool !== "undefined" && !!lampuSenterTool && lampuSenterTool.intensity > 0 },
    { id: "cd_hp_below_max", title: "Cek: Darah Pemain Tidak Penuh", fields: [], eval: () => typeof hpPemain !== "undefined" && hpPemain < 100 },
    { id: "cd_tool_count", title: "Cek: Jumlah Tool di Backpack", fields: [["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Jumlah", "val", "number"]], eval: d => typeof daftarCustomTools !== "undefined" && (d.op === ">=" ? daftarCustomTools.length >= d.val : daftarCustomTools.length <= d.val) },
    { id: "cd_veh_count", title: "Cek: Jumlah Kendaraan Aktif", fields: [["Op", "op", "sel", [[">=", ">="], ["==", "=="]]], ["Jumlah", "val", "number"]], eval: d => typeof daftarRakitan !== "undefined" && (d.op === ">=" ? daftarRakitan.length >= d.val : daftarRakitan.length == d.val) },
    { id: "cd_obj_visible", title: "Cek: Objek Sedang Terlihat", fields: [["Nama Objek", "target", "target"]], eval: d => { const o = v2FindObj(d.target); return !!o && !!o.visible; } },
    { id: "cd_obj_anchored", title: "Cek: Objek Berstatus Anchor", fields: [["Nama Objek", "target", "target"]], eval: d => { const o = v2FindObj(d.target); return !!(o && o.userData && o.userData.anchored); } },
    { id: "cd_obj_rot_y", title: "Cek: Sudut Putar Y Objek (Deg)", fields: [["Nama Objek", "target", "target"], ["Op", "op", "sel", [[">=", ">="], ["<=", "<="]]], ["Derajat", "deg", "number"]], eval: d => { const o = v2FindObj(d.target); if (!o) return false; const yDeg = (o.rotation.y * 180) / Math.PI; return d.op === ">=" ? yDeg >= d.deg : yDeg <= d.deg; } },
    { id: "cd_is_mobile", title: "Cek: Pemain Pakai HP / Touch", fields: [], eval: () => ("ontouchstart" in window) || navigator.maxTouchPoints > 0 },
    { id: "cd_is_owner", title: "Cek: Pemain adalah Owner Plot", fields: [], eval: () => typeof socInfoIzinPlot === "function" ? !!socInfoIzinPlot().isOwner : true },
    { id: "cd_compare_two_vars", title: "Cek: Bandingkan 2 SceneVars", fields: [["Var A", "varA", "text"], ["Op", "op", "sel", [[">=", ">="], ["<=", "<="], ["==", "=="]]], ["Var B", "varB", "text"]], eval: d => { if (typeof sceneVars === "undefined") return false; const a = Number(sceneVars[d.varA]) || 0, b = Number(sceneVars[d.varB]) || 0; return d.op === ">=" ? a >= b : (d.op === "<=" ? a <= b : a === b); } }
  ];

// =========================================================
// EXPANSION PACK V2: ACTION BARU BAGIAN 1 (KOTAK 2/6)
// =========================================================
  function v2FindObj(nama) {
    if (!nama) return null;
    const clean = String(nama).trim();
    if (typeof daftarNpcPlot !== "undefined") {
      const npc = daftarNpcPlot.find(n => n.nama === clean || n.id === clean);
      if (npc && npc.mesh) return npc.mesh;
    }
    if (typeof semuaObjekKota !== "undefined") {
      return semuaObjekKota.find(m => (m.userData.namaCustom || m.userData.jenis) === clean) || null;
    }
    return null;
  }

  let _v2CountdownVal = 0;
  let _v2CountdownActive = false;
  let _v2FreezeUntil = 0;
  let _v2ShakePower = 0;

  const V2_ACTS = [
    {
      id: "ac_start_countdown", title: "Act: Mulai Timer Countdown HUD",
      fields: [["Detik Hitung Mundur", "sec", "number"], ["Warna Teks", "col", "color"]],
      run: d => {
        _v2CountdownVal = Math.max(1, Number(d.sec) || 30);
        _v2CountdownActive = true;
        let box = document.getElementById("nl-v2-countdown");
        if (!box) {
          box = document.createElement("div");
          box.id = "nl-v2-countdown";
          box.style.cssText = "position:fixed;top:14px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.92);border:2px solid #38bdf8;border-radius:10px;padding:6px 16px;font-family:monospace;font-size:16px;font-weight:800;z-index:99990;pointer-events:none;";
          document.body.appendChild(box);
        }
        box.style.color = d.col || "#38bdf8";
        box.style.borderColor = d.col || "#38bdf8";
        box.style.display = "block";
        box.textContent = "⏱ " + _v2CountdownVal + "s";
      }
    },
    {
      id: "ac_explode_xyz", title: "Act: Ledakkan Koordinat XYZ",
      fields: [["X", "x", "number"], ["Y", "y", "number"], ["Z", "z", "number"], ["Radius", "rad", "number"]],
      run: d => { if (typeof buatLedakan === "function") buatLedakan(new THREE.Vector3(Number(d.x) || 0, Number(d.y) || 1, Number(d.z) || 0), Number(d.rad) || 8); }
    },
    {
      id: "ac_fire_projectile", title: "Act: Tembakkan Peluru dari Objek",
      fields: [["Nama Objek Penembak", "target", "target"], ["Ledakan Besar", "big", "sel", [["false", "Peluru Biasa"], ["true", "Peluru Meriam"]]]],
      run: d => {
        const o = v2FindObj(d.target);
        if (!o || typeof scene === "undefined" || typeof daftarPeluru === "undefined") return;
        const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(o.quaternion).normalize();
        const p = new THREE.Mesh(new THREE.SphereGeometry(d.big === "true" ? 0.45 : 0.22, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff5500 }));
        p.position.copy(o.position).addScaledVector(dir, 1.5);
        scene.add(p);
        daftarPeluru.push({ mesh: p, dir, umur: 75, besar: d.big === "true" });
      }
    },
    {
      id: "ac_pulse_scale", title: "Act: Kalikan Skala Objek",
      fields: [["Nama Objek", "target", "target"], ["Faktor Skala (misal 1.5)", "mul", "number"]],
      run: d => { const o = v2FindObj(d.target); if (o) o.scale.multiplyScalar(Math.max(0.1, Number(d.mul) || 1.2)); }
    },
    {
      id: "ac_random_color", title: "Act: Ubah Warna Objek Acak",
      fields: [["Nama Objek", "target", "target"]],
      run: d => { const o = v2FindObj(d.target); if (o && o.material) o.material.color.setHSL(Math.random(), 0.85, 0.55); }
    },
    {
      id: "ac_bind_trigger", title: "Act: Hubungkan Objek ke Saklar",
      fields: [["Nama Objek", "target", "target"], ["Nama Saklar/Tombol", "sw", "target"]],
      run: d => { const o = v2FindObj(d.target); if (o) o.userData.triggerBy = String(d.sw || "").trim(); }
    },
    {
      id: "ac_freeze_player", title: "Act: Bekukan Gerak Pemain (Stun)",
      fields: [["Durasi Beku (detik)", "sec", "number"]],
      run: d => { _v2FreezeUntil = performance.now() + Math.max(0.2, Number(d.sec) || 2) * 1000; }
    },
    {
      id: "ac_tp_to_obj", title: "Act: Teleport Pemain ke Objek",
      fields: [["Nama Objek/NPC Tujuan", "target", "target"], ["Tinggi Tambahan Y", "oy", "number"]],
      run: d => { const o = v2FindObj(d.target); if (o && typeof player !== "undefined") player.position.set(o.position.x, o.position.y + (Number(d.oy) || 2), o.position.z); }
    },
    {
      id: "ac_set_player_yaw", title: "Act: Arahkan Pandangan Pemain (Deg)",
      fields: [["Sudut Arah (0-360)", "deg", "number"]],
      run: d => { const rad = ((Number(d.deg) || 0) * Math.PI) / 180; if (typeof camYaw !== "undefined") camYaw = rad; if (typeof player !== "undefined") player.rotation.y = rad; }
    },
    {
      id: "ac_set_wanted", title: "Act: Atur Bintang Polisi (Wanted)",
      fields: [["Jumlah Bintang (0-5)", "star", "number"]],
      run: d => { if (typeof wantedLevel !== "undefined") wantedLevel = Math.max(0, Math.min(5, Math.round(Number(d.star) || 0))); }
    },

// =========================================================
// EXPANSION PACK V2: ACTION BARU BAGIAN 2 (KOTAK 3/6)
// =========================================================
    {
      id: "ac_set_nitro", title: "Act: Isi / Kosongkan Nitro Kendaraan",
      fields: [["Persen Nitro (0-100)", "pct", "number"]],
      run: d => { if (typeof nitroEnergi !== "undefined") nitroEnergi = Math.max(0, Math.min(100, Number(d.pct) || 100)); }
    },
    {
      id: "ac_boost_veh_up", title: "Act: Lontarkan Kendaraan ke Atas",
      fields: [["Ketinggian Tambahan", "up", "number"]],
      run: d => { if (typeof rakitanAktif !== "undefined" && rakitanAktif) { rakitanAktif.grup.position.y += Number(d.up) || 4; rakitanAktif.targetY = rakitanAktif.grup.position.y; } }
    },
    {
      id: "ac_eject_veh", title: "Act: Keluarkan Pemain dari Kendaraan",
      fields: [],
      run: () => {
        if (typeof mengemudiRakitan !== "undefined" && mengemudiRakitan) {
          mengemudiRakitan = false; adalahSopirRakitan = false; kursiAktif = null; rakitanAktif = null;
          if (typeof player !== "undefined") { player.visible = true; player.position.x += 2.5; }
        }
      }
    },
    {
      id: "ac_clear_tools", title: "Act: Kosongkan Semua Tool di Tas",
      fields: [],
      run: () => {
        if (typeof lepasToolDiTangan === "function") lepasToolDiTangan();
        if (typeof daftarCustomTools !== "undefined") { daftarCustomTools.length = 0; if (typeof renderBackpackHotbar === "function") renderBackpackHotbar(); }
      }
    },
    {
      id: "ac_unequip_tool", title: "Act: Simpan Tool yang Dipegang",
      fields: [],
      run: () => { if (typeof lepasToolDiTangan === "function") lepasToolDiTangan(); if (typeof renderBackpackHotbar === "function") renderBackpackHotbar(); }
    },
    {
      id: "ac_screen_fade", title: "Act: Efek Layar Gelap (Fade)",
      fields: [["Durasi Gelap (detik)", "sec", "number"]],
      run: d => {
        let ov = document.getElementById("nl-v2-fade");
        if (!ov) {
          ov = document.createElement("div");
          ov.id = "nl-v2-fade";
          ov.style.cssText = "position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:99989;transition:opacity 0.35s;";
          document.body.appendChild(ov);
        }
        ov.style.opacity = "1";
        setTimeout(() => { ov.style.opacity = "0"; }, Math.max(0.3, Number(d.sec) || 1.2) * 1000);
      }
    },
    {
      id: "ac_cam_shake", title: "Act: Getarkan Kamera Layar (Gempa)",
      fields: [["Kekuatan Getar (0.1 - 1.5)", "pow", "number"]],
      run: d => { _v2ShakePower = Math.max(0.1, Math.min(1.5, Number(d.pow) || 0.5)); }
    },
    {
      id: "ac_send_sys_chat", title: "Act: Kirim Pengumuman ke Chat",
      fields: [["Isi Pesan", "msg", "text"]],
      run: d => { if (typeof socKirimChat === "function" && d.msg) socKirimChat("[SISTEM] " + d.msg); }
    },
    {
      id: "ac_set_fog_density", title: "Act: Ubah Ketebalan Kabut",
      fields: [["Kepadatan (0.001 - 0.05)", "dens", "number"]],
      run: d => { if (typeof scene !== "undefined" && scene.fog) scene.fog.density = Math.max(0, Math.min(0.08, Number(d.dens) || 0.005)); }
    },
    {
      id: "ac_sync_var_global", title: "Act: Simpan SceneVar ke GlobalVars",
      fields: [["Nama Variabel", "vname", "text"]],
      run: d => {
        if (typeof sceneVars !== "undefined" && typeof globalVars !== "undefined" && d.vname) {
          globalVars[d.vname] = sceneVars[d.vname];
          if (typeof simpanGlobalVars === "function") simpanGlobalVars();
        }
      }
    }
  ];

  const V2_ALL = {};
  V2_EVENTS.forEach(e => {
    const defData = {};
    e.fields.forEach(f => { defData[f.at(1)] = f.at(2) === "number" ? 0 : ""; });
    V2_ALL[e.id] = { cat: "event", title: e.title, fields: e.fields, defData, outputs: [{ id: "out_0", label: "Next" }] };
  });
  V2_CONDS.forEach(c => {
    const defData = {};
    c.fields.forEach(f => { defData[f.at(1)] = f.at(2) === "number" ? 0 : (f.at(2) === "sel" ? f.at(3).at(0).at(0) : ""); });
    V2_ALL[c.id] = { cat: "condition", title: c.title, fields: c.fields, defData, eval: c.eval, outputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] };
  });
  V2_ACTS.forEach(a => {
    const defData = {};
    a.fields.forEach(f => { defData[f.at(1)] = f.at(2) === "number" ? 1 : (f.at(2) === "color" ? "#38bdf8" : (f.at(2) === "sel" ? f.at(3).at(0).at(0) : "")); });
    V2_ALL[a.id] = { cat: "action", title: a.title, fields: a.fields, defData, run: a.run, outputs: [{ id: "out_0", label: "Next" }] };
  });

// =========================================================
// EXPANSION PACK V2: EKSEKUTOR & PEMICU EVENT (KOTAK 4/6)
// =========================================================
  const _prevChainV2 = window.jalankanRantaiEkspansi;
  window.jalankanRantaiEkspansi = function (graph, fromNodeId, portId = "out_0", depth = 0) {
    if (!graph || depth > 35) return;
    const wire = graph.wires.find(w => w.fromNode === fromNodeId && w.fromPort === portId);
    if (!wire) return;
    const nd = graph.nodes.find(n => n.id === wire.toNode);
    if (!nd) return;

    const spec = V2_ALL[nd.type];
    if (spec) {
      const d = nd.data || {};
      if (spec.cat === "condition") {
        let ok = false;
        try { ok = !!spec.eval(d); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, ok ? "out_0" : "out_1", depth + 1);
      } else if (spec.cat === "action") {
        try { spec.run(d); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
      }
      return;
    }

    if (typeof _prevChainV2 === "function") _prevChainV2(graph, fromNodeId, portId, depth);
  };

  function picuEventV2(evType, filterFn) {
    if ((typeof modeDev !== "undefined" && modeDev) || !plotAktifId || !Array.isArray(window.daftarDialogGraph)) return;
    window.daftarDialogGraph.forEach(g => {
      if (g.aktif === false) return;
      (g.nodes || []).forEach(nd => {
        if (nd.type === evType && (!filterFn || filterFn(nd.data || {}))) {
          window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
        }
      });
    });
  }

  // Kaitkan Event Tembakan & Ayun Tool
  if (typeof gunakanToolAktif === "function" && !gunakanToolAktif._v2Hooked) {
    const _asliToolV2 = gunakanToolAktif;
    gunakanToolAktif = function () {
      const nm = typeof toolDipakaiAktif !== "undefined" && toolDipakaiAktif ? toolDipakaiAktif.nama : "";
      _asliToolV2();
      picuEventV2("ev_on_tool_use", d => !d.toolName || String(d.toolName).trim() === nm);
    };
    gunakanToolAktif._v2Hooked = true;
  }

  // Kaitkan Event Chat Command
  if (typeof socKirimChat === "function" && !socKirimChat._v2Hooked) {
    const _asliChatV2 = socKirimChat;
    socKirimChat = function (teks) {
      _asliChatV2(teks);
      const low = String(teks || "").toLowerCase();
      picuEventV2("ev_on_chat_cmd", d => d.keyword && low.includes(String(d.keyword).toLowerCase().trim()));
    };
    socKirimChat._v2Hooked = true;
  }

  // Kaitkan Event Lompat, Harpoon/Klakson & Klik Tembak
  window.addEventListener("keydown", e => {
    if ((typeof modeDev !== "undefined" && modeDev) || !plotAktifId) return;
    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.code === "Space" && typeof diTanah !== "undefined" && diTanah) picuEventV2("ev_on_jump");
    if (e.code === "KeyH") picuEventV2("ev_on_horn_harpoon");
  });

  window.addEventListener("mousedown", e => {
    if ((typeof modeDev !== "undefined" && modeDev) || e.button !== 0 || e.target.tagName !== "CANVAS") return;
    if (!(typeof toolDipakaiAktif !== "undefined" && toolDipakaiAktif)) picuEventV2("ev_on_shoot");
  });

  window.addEventListener("orientationchange", () => picuEventV2("ev_on_orientation"));

// =========================================================
// EXPANSION PACK V2: STATE WATCHER & DROPDOWN (KOTAK 5/6)
// =========================================================
  let _lastMoneyV2 = null;
  let _lastVarsSnapV2 = {};
  const _inZoneSetV2 = new Set();
  let _vehBrokenFiredV2 = false;
  let _nightFiredV2 = false;
  let _freezeLockPos = null;

  (function loopEfekCepatV2() {
    requestAnimationFrame(loopEfekCepatV2);
    if (_v2ShakePower > 0.01 && typeof camera !== "undefined") {
      camera.position.x += (Math.random() - 0.5) * _v2ShakePower;
      camera.position.y += (Math.random() - 0.5) * _v2ShakePower;
      _v2ShakePower *= 0.88;
    }
    if (_v2FreezeUntil > performance.now() && typeof player !== "undefined") {
      if (!_freezeLockPos) _freezeLockPos = player.position.clone();
      player.position.copy(_freezeLockPos);
    } else {
      _freezeLockPos = null;
    }
  })();

  setInterval(() => {
    if (_v2CountdownActive) {
      _v2CountdownVal = Math.max(0, _v2CountdownVal - 1);
      const box = document.getElementById("nl-v2-countdown");
      if (box) box.textContent = "⏱ " + _v2CountdownVal + "s";
      if (_v2CountdownVal <= 0) {
        _v2CountdownActive = false;
        if (box) box.style.display = "none";
        picuEventV2("ev_on_countdown_end");
      }
    }

    if ((typeof modeDev !== "undefined" && modeDev) || !plotAktifId) return;

    if (typeof totalUang !== "undefined") {
      if (_lastMoneyV2 !== null && totalUang !== _lastMoneyV2) picuEventV2("ev_on_money_change");
      _lastMoneyV2 = totalUang;
    }

    if (typeof sceneVars !== "undefined") {
      Object.keys(sceneVars).forEach(k => {
        if (_lastVarsSnapV2[k] !== undefined && _lastVarsSnapV2[k] !== sceneVars[k]) {
          picuEventV2("ev_on_var_change", d => String(d.vname || "").trim() === k);
        }
        _lastVarsSnapV2[k] = sceneVars[k];
      });
    }

    if (typeof rakitanAktif !== "undefined" && rakitanAktif) {
      if (rakitanAktif.rusak && !_vehBrokenFiredV2) { _vehBrokenFiredV2 = true; picuEventV2("ev_on_veh_break"); }
      else if (!rakitanAktif.rusak) _vehBrokenFiredV2 = false;
    }

    if (typeof scene !== "undefined" && scene.background) {
      const hex = scene.background.getHex();
      const isNight = hex === 0x090d16 || hex === 0x0b0720;
      if (isNight && !_nightFiredV2) { _nightFiredV2 = true; picuEventV2("ev_on_night_time"); }
      else if (!isNight) _nightFiredV2 = false;
    }

    if (typeof player !== "undefined" && Array.isArray(window.daftarDialogGraph)) {
      window.daftarDialogGraph.forEach(g => {
        if (g.aktif === false) return;
        (g.nodes || []).filter(n => n.type === "ev_on_zone_exit").forEach(nd => {
          const d = nd.data || {};
          const inside = Math.abs(player.position.x - (Number(d.cx) || 0)) <= (Number(d.rad) || 5) &&
                         Math.abs(player.position.z - (Number(d.cz) || 0)) <= (Number(d.rad) || 5);
          if (inside) _inZoneSetV2.add(nd.id);
          else if (_inZoneSetV2.has(nd.id)) {
            _inZoneSetV2.delete(nd.id);
            window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
          }
        });
      });
    }
  }, 1000);

// =========================================================
// EXPANSION PACK V2: DROPDOWN & INSPECTOR (KOTAK 6/6)
// =========================================================
  function pasangDropdownV2() {
    const map = [
      { id: "nl-add-ev", label: "★ Event Lanjutan", list: V2_EVENTS, cut: "Ev: " },
      { id: "nl-add-cd", label: "★ Condition Lanjutan", list: V2_CONDS, cut: "Cek: " },
      { id: "nl-add-ac", label: "★ Action Lanjutan", list: V2_ACTS, cut: "Act: " }
    ];

    map.forEach(cfg => {
      const sel = document.getElementById(cfg.id);
      if (!sel || sel.dataset.v2Added === "1") return;
      sel.dataset.v2Added = "1";

      const og = document.createElement("optgroup");
      og.label = cfg.label;
      cfg.list.forEach(it => {
        const opt = document.createElement("option");
        opt.value = it.id;
        opt.textContent = it.title.replace(cfg.cut, "");
        og.appendChild(opt);
      });
      sel.appendChild(og);

      sel.addEventListener("change", e => {
        const spec = V2_ALL[e.target.value];
        if (!spec) return;
        e.stopImmediatePropagation();
        const key = e.target.value;
        e.target.value = "";
        const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
        if (!g) return;
        g.nodes.push({
          id: "nd_" + Date.now() + "_" + Math.floor(Math.random() * 999),
          cat: spec.cat,
          type: key,
          x: 170 + Math.round(Math.random() * 50),
          y: 100 + Math.round(Math.random() * 50),
          data: JSON.parse(JSON.stringify(spec.defData)),
          outputs: JSON.parse(JSON.stringify(spec.outputs))
        });
        if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
        if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
      }, true);
    });
  }

  document.addEventListener("click", e => {
    const card = e.target.closest(".nl-card");
    if (!card || e.target.closest("[data-del-nd]")) return;
    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    const nd = g && g.nodes.find(n => n.id === card.dataset.nodeId);
    const spec = nd && V2_ALL[nd.type];
    if (!spec) return;

    setTimeout(() => {
      const box = document.getElementById("nl-inspector");
      if (!box) return;
      if (!nd.data) nd.data = JSON.parse(JSON.stringify(spec.defData));
      const d = nd.data;

      const h = card.querySelector(".nl-chead span");
      if (h) h.textContent = spec.title;
      box.innerHTML = "<b style='color:#facc15;'>" + spec.title + "</b>";

      if (spec.fields.length === 0) {
        box.innerHTML += "<div style='color:#94a3b8;font-size:11px;'>Otomatis aktif tanpa parameter tambahan.</div>";
        return;
      }

      const daftarTarget = Array.of();
      if (typeof daftarNpcPlot !== "undefined") daftarNpcPlot.forEach(n => { if (n.nama) daftarTarget.push(n.nama); });
      if (typeof semuaObjekKota !== "undefined") semuaObjekKota.forEach(m => {
        const nm = m.userData.namaCustom || m.userData.jenis;
        if (nm && !daftarTarget.includes(nm)) daftarTarget.push(nm);
      });

      spec.fields.forEach(f => {
        const [label, key, tipe, opts] = f;
        const wrap = document.createElement("label");
        wrap.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
        wrap.innerHTML = "<span>" + label + "</span>";

        const simpan = val => {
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
            op.value = o.at(0); op.textContent = o.at(1);
            if (String(d[key]) === String(o.at(0))) op.selected = true;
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

          if (tipe === "target" && daftarTarget.length > 0) {
            const pick = document.createElement("select");
            pick.style.cssText = "margin:2px 0 0 0;padding:2px 4px;font-size:10px;background:#1e293b;color:#38bdf8;";
            pick.innerHTML = "<option value=''>-- Pilih Cepat --</option>" + daftarTarget.map(nm => "<option value='" + nm + "'>" + nm + "</option>").join("");
            pick.onchange = ev => { if (ev.target.value) { inp.value = ev.target.value; simpan(ev.target.value); } };
            wrap.appendChild(pick);
          }
        }
        box.appendChild(wrap);
      });
    }, 15);
  }, true);

  setInterval(() => {
    const modal = document.getElementById("node-logic-studio-modal");
    if (modal && getComputedStyle(modal).display !== "none") pasangDropdownV2();
  }, 300);
})();
// =========================================================
// RANDOM & RNG STUDIO PACK: 16 FITUR ACAK (KOTAK 1/4)
// Tempel paling bawah di file Node & Event Studio
// =========================================================
(function initRandomRngNodePack() {
  function rngInt(min, max) {
    const a = Math.min(Number(min) || 0, Number(max) || 0);
    const b = Math.max(Number(min) || 0, Number(max) || 0);
    return Math.floor(Math.random() * (b - a + 1)) + a;
  }

  function rngFindObj(nama) {
    if (!nama) return null;
    const clean = String(nama).trim();
    if (typeof daftarNpcPlot !== "undefined") {
      const npc = daftarNpcPlot.find(n => n.nama === clean || n.id === clean);
      if (npc && npc.mesh) return npc.mesh;
    }
    if (typeof semuaObjekKota !== "undefined") {
      return semuaObjekKota.find(m => (m.userData.namaCustom || m.userData.jenis) === clean) || null;
    }
    return null;
  }

  const RNG_EVENTS = [
    { id: "ev_rand_timer", title: "Ev: Timer Jeda Acak (Detik)", fields: [["Min Detik", "minSec", "number"], ["Max Detik", "maxSec", "number"]] },
    { id: "ev_rand_tick", title: "Ev: Peluang Acak Tiap Detik (%)", fields: [["Peluang per Detik (1-100%)", "chance", "number"]] }
  ];

  const RNG_CONDS = [
    { id: "cd_rand_dice", title: "Cek: Lempar Dadu (1 - Sisi)", fields: [["Jumlah Sisi Dadu", "sides", "number"], ["Op", "op", "sel", [[">=", ">="], ["<=", "<="], ["==", "=="]]], ["Angka Target", "target", "number"]], eval: d => { const roll = rngInt(1, Math.max(2, d.sides || 6)); return d.op === ">=" ? roll >= d.target : (d.op === "<=" ? roll <= d.target : roll === Number(d.target)); } },
    { id: "cd_rand_coin", title: "Cek: Lempar Koin (50% / 50%)", fields: [], eval: () => Math.random() < 0.5 },
    { id: "cd_rand_luck_var", title: "Cek: Peluang + Bonus Variabel Luck", fields: [["Peluang Dasar (%)", "base", "number"], ["Nama Var Bonus (Luck)", "luckVar", "text"]], eval: d => { const bonus = (typeof sceneVars !== "undefined" && d.luckVar) ? (Number(sceneVars[d.luckVar]) || 0) : 0; return (Math.random() * 100) <= ((Number(d.base) || 10) + bonus); } },
    { id: "cd_rand_pick_check", title: "Cek: Undi Daftar Kata Cocok", fields: [["Daftar Kata (pisah koma)", "list", "text"], ["Kata Menang", "win", "text"]], eval: d => { const arr = String(d.list || "").split(",").map(s => s.trim()).filter(Boolean); if (!arr.length) return false; const picked = arr.at(Math.floor(Math.random() * arr.length)); return picked.toLowerCase() === String(d.win || "").trim().toLowerCase(); } },
    { id: "cd_var_in_rand_range", title: "Cek: Variabel di Rentang Acak", fields: [["Nama SceneVar", "vname", "text"], ["Batas Bawah", "min", "number"], ["Batas Atas", "max", "number"]], eval: d => { if (typeof sceneVars === "undefined") return false; const v = Number(sceneVars[d.vname]) || 0; const r = rngInt(d.min, d.max); return v >= r; } }
  ];

// =========================================================
// RANDOM & RNG STUDIO PACK: ACTION ACAK (KOTAK 2/4)
// =========================================================
  const RNG_ACTS = [
    {
      id: "ac_rand_branch", title: "Act: Gacha Cabang Acak (Multi-Jalur)",
      fields: [["Jumlah Jalur (2 - 4)", "ways", "number"]],
      multiOut: true
    },
    {
      id: "ac_rand_tp_area", title: "Act: Teleport Pemain ke Titik Acak",
      fields: [["Min X", "minX", "number"], ["Max X", "maxX", "number"], ["Min Z", "minZ", "number"], ["Max Z", "maxZ", "number"], ["Tinggi Y", "y", "number"]],
      run: d => { if (typeof player !== "undefined") player.position.set(rngInt(d.minX, d.maxX), Number(d.y) || 2, rngInt(d.minZ, d.maxZ)); }
    },
    {
      id: "ac_rand_spawn_obj", title: "Act: Spawn Blok Acak di Sekitar Pemain",
      fields: [["Jenis Blok (part_block/tnt_barrel)", "jenis", "text"], ["Radius Sebaran (m)", "rad", "number"], ["Tinggi Y", "y", "number"]],
      run: d => {
        if (typeof taruhObjek !== "function" || typeof player === "undefined") return;
        const r = Math.max(2, Number(d.rad) || 10);
        const rx = Math.round(player.position.x + (Math.random() * 2 - 1) * r);
        const rz = Math.round(player.position.z + (Math.random() * 2 - 1) * r);
        const hex = "#" + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0");
        taruhObjek(String(d.jenis || "part_block").trim(), rx, rz, { y: Number(d.y) || 2, warna: hex, anchored: true });
      }
    },
    {
      id: "ac_rand_text_var", title: "Act: Pilih Teks Acak ke Variabel",
      fields: [["Nama SceneVar", "vname", "text"], ["Pilihan (pisah koma)", "list", "text"]],
      run: d => {
        if (typeof sceneVars === "undefined" || !d.vname) return;
        const arr = String(d.list || "Item A,Item B,Zonk").split(",").map(s => s.trim()).filter(Boolean);
        sceneVars[d.vname] = arr.length ? arr.at(Math.floor(Math.random() * arr.length)) : "";
        if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true);
      }
    },
    {
      id: "ac_rand_money", title: "Act: Hadiah / Potong Uang Acak",
      fields: [["Min Uang ($)", "min", "number"], ["Max Uang ($)", "max", "number"]],
      run: d => {
        if (typeof totalUang === "undefined") return;
        totalUang = Math.max(0, totalUang + rngInt(d.min, d.max));
        if (typeof simpanUangKeBrowser === "function") simpanUangKeBrowser();
      }
    },
    {
      id: "ac_rand_move_obj", title: "Act: Pindah Objek ke Posisi Acak",
      fields: [["Nama Objek", "target", "target"], ["Min X", "minX", "number"], ["Max X", "maxX", "number"], ["Min Z", "minZ", "number"], ["Max Z", "maxZ", "number"]],
      run: d => {
        const o = rngFindObj(d.target);
        if (o) { o.position.x = rngInt(d.minX, d.maxX); o.position.z = rngInt(d.minZ, d.maxZ); }
      }
    },
    {
      id: "ac_rand_env", title: "Act: Acak Cuaca & Langit Kota",
      fields: [],
      run: () => {
        const modes = Array.of("siang", "sore", "malam", "neon");
        if (typeof setAtmosferScene === "function") setAtmosferScene(modes.at(Math.floor(Math.random() * modes.length)));
        if (typeof toggleHujan === "function") toggleHujan(Math.random() < 0.45);
      }
    },
    {
      id: "ac_rand_scale_obj", title: "Act: Acak Ukuran / Skala Objek",
      fields: [["Nama Objek", "target", "target"], ["Min Skala", "minS", "number"], ["Max Skala", "maxS", "number"]],
      run: d => {
        const o = rngFindObj(d.target);
        if (!o) return;
        const a = Math.max(0.2, Number(d.minS) || 0.5);
        const b = Math.max(a, Number(d.maxS) || 2.5);
        o.scale.setScalar(a + Math.random() * (b - a));
      }
    },
    {
      id: "ac_rand_sound", title: "Act: Bunyikan Nada Acak (Gacha FX)",
      fields: [["Min Hz", "minHz", "number"], ["Max Hz", "maxHz", "number"]],
      run: d => { if (typeof bunyiSynth === "function") bunyiSynth(rngInt(d.minHz || 300, d.maxHz || 950), 0.16, "triangle", 0.07); }
    }
  ];

  const RNG_SPECS = {};
  RNG_EVENTS.forEach(e => {
    const defData = { minSec: 2, maxSec: 6, chance: 25 };
    RNG_SPECS[e.id] = { cat: "event", title: e.title, fields: e.fields, defData, outputs: [{ id: "out_0", label: "Next" }] };
  });
  RNG_CONDS.forEach(c => {
    const defData = { sides: 6, op: ">=", target: 4, base: 30, luckVar: "Luck", list: "Menang,Zonk", win: "Menang", vname: "Skor", min: 1, max: 100 };
    RNG_SPECS[c.id] = { cat: "condition", title: c.title, fields: c.fields, defData, eval: c.eval, outputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }] };
  });
  RNG_ACTS.forEach(a => {
    const defData = { ways: 3, minX: -20, maxX: 20, minZ: -20, maxZ: 20, y: 2, jenis: "part_block", rad: 12, vname: "Hadiah", list: "Pedang,Perisai,Uang,Zonk", min: 50, max: 300, target: "", minS: 0.5, maxS: 2.5, minHz: 350, maxHz: 900 };
    const outs = a.multiOut
      ? [{ id: "out_0", label: "Jalur 1" }, { id: "out_1", label: "Jalur 2" }, { id: "out_2", label: "Jalur 3" }]
      : [{ id: "out_0", label: "Next" }];
    RNG_SPECS[a.id] = { cat: "action", title: a.title, fields: a.fields, defData, run: a.run, multiOut: !!a.multiOut, outputs: outs };
  });

// =========================================================
// RANDOM & RNG STUDIO PACK: EKSEKUTOR & TIMER (KOTAK 3/4)
// =========================================================
  const _prevChainRng = window.jalankanRantaiEkspansi;
  window.jalankanRantaiEkspansi = function (graph, fromNodeId, portId = "out_0", depth = 0) {
    if (!graph || depth > 35) return;
    const wire = graph.wires.find(w => w.fromNode === fromNodeId && w.fromPort === portId);
    if (!wire) return;
    const nd = graph.nodes.find(n => n.id === wire.toNode);
    if (!nd) return;

    const spec = RNG_SPECS[nd.type];
    if (spec) {
      const d = nd.data || {};
      if (spec.cat === "condition") {
        let ok = false;
        try { ok = !!spec.eval(d); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, ok ? "out_0" : "out_1", depth + 1);
      } else if (spec.multiOut) {
        const jml = Math.max(2, Math.min(4, parseInt(d.ways, 10) || 3));
        const terpilih = Math.floor(Math.random() * jml);
        window.jalankanRantaiEkspansi(graph, nd.id, "out_" + terpilih, depth + 1);
      } else if (spec.cat === "action") {
        try { spec.run(d); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
      }
      return;
    }

    if (typeof _prevChainRng === "function") _prevChainRng(graph, fromNodeId, portId, depth);
  };

  const _rngNextTriggerMap = new Map();
  let _lastRngPid = null;

  setInterval(() => {
    const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
    if (pid !== _lastRngPid) {
      _lastRngPid = pid;
      _rngNextTriggerMap.clear();
    }
    if ((typeof modeDev !== "undefined" && modeDev) || !pid || !Array.isArray(window.daftarDialogGraph)) return;

    const now = performance.now();
    window.daftarDialogGraph.forEach(g => {
      if (g.aktif === false) return;
      (g.nodes || []).forEach(nd => {
        const d = nd.data || {};
        if (nd.type === "ev_rand_timer") {
          const k = g.id + ":" + nd.id;
          let targetTime = _rngNextTriggerMap.get(k);
          if (!targetTime) {
            const jeda = rngInt(Math.max(1, d.minSec || 2), Math.max(2, d.maxSec || 6)) * 1000;
            _rngNextTriggerMap.set(k, now + jeda);
          } else if (now >= targetTime) {
            const jeda = rngInt(Math.max(1, d.minSec || 2), Math.max(2, d.maxSec || 6)) * 1000;
            _rngNextTriggerMap.set(k, now + jeda);
            window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
          }
        } else if (nd.type === "ev_rand_tick") {
          const ch = Math.max(0.1, Math.min(100, Number(d.chance) || 15));
          if (Math.random() * 100 <= ch) {
            window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
          }
        }
      });
    });
  }, 1000);

// =========================================================
// RANDOM & RNG STUDIO PACK: DROPDOWN & INSPECTOR (KOTAK 4/4)
// =========================================================
  function pasangDropdownRng() {
    const map = [
      { id: "nl-add-ev", label: "★ Random / RNG Event", list: RNG_EVENTS, cut: "Ev: " },
      { id: "nl-add-cd", label: "★ Random / RNG Condition", list: RNG_CONDS, cut: "Cek: " },
      { id: "nl-add-ac", label: "★ Random / Gacha Action", list: RNG_ACTS, cut: "Act: " }
    ];

    map.forEach(cfg => {
      const sel = document.getElementById(cfg.id);
      if (!sel || sel.dataset.rngAdded === "1") return;
      sel.dataset.rngAdded = "1";

      const og = document.createElement("optgroup");
      og.label = cfg.label;
      cfg.list.forEach(it => {
        const opt = document.createElement("option");
        opt.value = it.id;
        opt.textContent = it.title.replace(cfg.cut, "");
        og.appendChild(opt);
      });
      sel.appendChild(og);

      sel.addEventListener("change", e => {
        const spec = RNG_SPECS[e.target.value];
        if (!spec) return;
        e.stopImmediatePropagation();
        const key = e.target.value;
        e.target.value = "";
        const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
        if (!g) return;
        g.nodes.push({
          id: "nd_" + Date.now() + "_" + Math.floor(Math.random() * 999),
          cat: spec.cat,
          type: key,
          x: 190 + Math.round(Math.random() * 50),
          y: 120 + Math.round(Math.random() * 50),
          data: JSON.parse(JSON.stringify(spec.defData)),
          outputs: JSON.parse(JSON.stringify(spec.outputs))
        });
        if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
        if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
      }, true);
    });
  }

  document.addEventListener("click", e => {
    const card = e.target.closest(".nl-card");
    if (!card || e.target.closest("[data-del-nd]")) return;
    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    const nd = g && g.nodes.find(n => n.id === card.dataset.nodeId);
    const spec = nd && RNG_SPECS[nd.type];
    if (!spec) return;

    setTimeout(() => {
      const box = document.getElementById("nl-inspector");
      if (!box) return;
      if (!nd.data) nd.data = JSON.parse(JSON.stringify(spec.defData));
      const d = nd.data;

      const h = card.querySelector(".nl-chead span");
      if (h) h.textContent = spec.title;
      box.innerHTML = "<b style='color:#facc15;'>" + spec.title + "</b>";

      if (spec.fields.length === 0) {
        box.innerHTML += "<div style='color:#94a3b8;font-size:11px;'>Peluang 50:50 otomatis tanpa parameter.</div>";
        return;
      }

      const daftarTarget = Array.of();
      if (typeof daftarNpcPlot !== "undefined") daftarNpcPlot.forEach(n => { if (n.nama) daftarTarget.push(n.nama); });
      if (typeof semuaObjekKota !== "undefined") semuaObjekKota.forEach(m => {
        const nm = m.userData.namaCustom || m.userData.jenis;
        if (nm && !daftarTarget.includes(nm)) daftarTarget.push(nm);
      });

      spec.fields.forEach(f => {
        const [label, key, tipe, opts] = f;
        const wrap = document.createElement("label");
        wrap.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
        wrap.innerHTML = "<span>" + label + "</span>";

        const simpan = val => {
          d[key] = tipe === "number" ? (parseFloat(val) || 0) : val;
          if (spec.multiOut && key === "ways") {
            const jml = Math.max(2, Math.min(4, parseInt(d.ways, 10) || 3));
            nd.outputs = Array.from({ length: jml }, (_, idx) => ({ id: "out_" + idx, label: "Jalur " + (idx + 1) }));
            if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
          }
          if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
          const desc = card.querySelector(".nl-desc");
          if (desc) desc.textContent = Object.keys(d).map(k => k + ":" + d[k]).slice(0, 2).join(" | ");
        };

        if (tipe === "sel") {
          const s = document.createElement("select");
          s.style.margin = "0";
          opts.forEach(o => {
            const op = document.createElement("option");
            op.value = o.at(0); op.textContent = o.at(1);
            if (String(d[key]) === String(o.at(0))) op.selected = true;
            s.appendChild(op);
          });
          s.onchange = ev => simpan(ev.target.value);
          wrap.appendChild(s);
        } else {
          const inp = document.createElement("input");
          inp.type = tipe === "number" ? "number" : "text";
          inp.step = "0.1";
          inp.value = d[key] !== undefined ? d[key] : "";
          inp.style.margin = "0";
          inp.oninput = ev => simpan(ev.target.value);
          wrap.appendChild(inp);

          if (tipe === "target" && daftarTarget.length > 0) {
            const pick = document.createElement("select");
            pick.style.cssText = "margin:2px 0 0 0;padding:2px 4px;font-size:10px;background:#1e293b;color:#38bdf8;";
            pick.innerHTML = "<option value=''>-- Pilih Cepat --</option>" + daftarTarget.map(nm => "<option value='" + nm + "'>" + nm + "</option>").join("");
            pick.onchange = ev => { if (ev.target.value) { inp.value = ev.target.value; simpan(ev.target.value); } };
            wrap.appendChild(pick);
          }
        }
        box.appendChild(wrap);
      });
    }, 15);
  }, true);

  setInterval(() => {
    const modal = document.getElementById("node-logic-studio-modal");
    if (modal && getComputedStyle(modal).display !== "none") pasangDropdownRng();
  }, 300);
})();

// =========================================================
// ULTIMATE STUDIO SUITE V3: FLOW, FISIKA, PROMPT, MP & PRESET (KOTAK 1/6)
// Tempel paling bawah di file Node & Event Studio
// =========================================================
(function initUltimateNodeSuiteV3() {
  const _v3CdMap = new Map();
  const _v3FlipMap = new Map();
  const _v3AttachedObjs = new Map();
  const _v3LiveWires = new Map();

  function v3FindObj(nama) {
    if (!nama) return null;
    const clean = String(nama).trim();
    if (clean.toLowerCase() === "player" && typeof player !== "undefined") return player;
    if (typeof daftarNpcPlot !== "undefined") {
      const npc = daftarNpcPlot.find(n => n.nama === clean || n.id === clean);
      if (npc && npc.mesh) return npc.mesh;
    }
    if (typeof semuaObjekKota !== "undefined") {
      return semuaObjekKota.find(m => (m.userData.namaCustom || m.userData.jenis) === clean) || null;
    }
    return null;
  }

  const V3_SPECS = {
    // 1. FLOW CONTROL
    fl_loop: {
      cat: "action", title: "Flow: Repeat / For-Loop (N Kali)",
      defData: { count: 5, delayMs: 150, idxVar: "LoopIndex" },
      outputs: [{ id: "out_0", label: "Tiap Putaran" }, { id: "out_1", label: "Selesai" }],
      runAsync: (graph, nd) => {
        const d = nd.data || {};
        const total = Math.max(1, Math.min(50, parseInt(d.count, 10) || 5));
        const jeda = Math.max(0, Number(d.delayMs) || 0);
        let i = 0;
        const step = () => {
          if (typeof modeDev !== "undefined" && modeDev) return;
          if (i < total) {
            i++;
            if (typeof sceneVars !== "undefined" && d.idxVar) sceneVars[d.idxVar] = i;
            window.jalankanRantaiEkspansi(graph, nd.id, "out_0", 1);
            if (jeda > 0) setTimeout(step, jeda);
            else step();
          } else {
            window.jalankanRantaiEkspansi(graph, nd.id, "out_1", 1);
          }
        };
        step();
      }
    },
    fl_sequence: {
      cat: "action", title: "Flow: Sequence (Pecah 3 Jalur)",
      defData: {},
      outputs: [{ id: "out_0", label: "Jalur 1" }, { id: "out_1", label: "Jalur 2" }, { id: "out_2", label: "Jalur 3" }],
      runAsync: (graph, nd) => {
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", 1);
        window.jalankanRantaiEkspansi(graph, nd.id, "out_1", 1);
        window.jalankanRantaiEkspansi(graph, nd.id, "out_2", 1);
      }
    },
    fl_cooldown: {
      cat: "condition", title: "Flow: Cooldown / Anti-Spam Gate",
      defData: { sec: 2.0 },
      outputs: [{ id: "out_0", label: "Siap (Pass)" }, { id: "out_1", label: "Cooldown" }],
      eval: (d, nd) => {
        const now = performance.now();
        const readyAt = _v3CdMap.get(nd.id) || 0;
        if (now < readyAt) return false;
        _v3CdMap.set(nd.id, now + Math.max(0.1, Number(d.sec) || 2) * 1000);
        return true;
      }
    },
    fl_flipflop: {
      cat: "condition", title: "Flow: Toggle Flip-Flop (A / B)",
      defData: {},
      outputs: [{ id: "out_0", label: "Jalur A (ON)" }, { id: "out_1", label: "Jalur B (OFF)" }],
      eval: (d, nd) => {
        const next = !_v3FlipMap.get(nd.id);
        _v3FlipMap.set(nd.id, next);
        return next;
      }
    },

    // 2. INTERAKSI DUNIA & FISIKA 3D
    cd_raycast_los: {
      cat: "condition", title: "Cek: Line-of-Sight (Terlihat NPC/Objek)",
      defData: { observer: "NPC #1", maxDist: 25 },
      outputs: [{ id: "out_0", label: "Terlihat" }, { id: "out_1", label: "Terhalang" }],
      eval: d => {
        const obs = v3FindObj(d.observer);
        if (!obs || typeof player === "undefined" || typeof semuaObjekKota === "undefined") return false;
        const pFrom = obs.position.clone().add(new THREE.Vector3(0, 1.2, 0));
        const pTo = player.position.clone().add(new THREE.Vector3(0, 1.0, 0));
        const dist = pFrom.distanceTo(pTo);
        if (dist > (Number(d.maxDist) || 25)) return false;
        const ray = new THREE.Raycaster(pFrom, pTo.clone().sub(pFrom).normalize(), 0.2, dist - 0.3);
        const dinding = semuaObjekKota.filter(o => o !== obs && o.visible && o.userData.collision);
        return ray.intersectObjects(dinding, false).length === 0;
      }
    },
    cd_touch_group: {
      cat: "condition", title: "Cek: Menyentuh Objek di Folder / Tag",
      defData: { filterType: "folder", value: "Folder Utama" },
      outputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }],
      eval: d => {
        if (typeof player === "undefined" || typeof semuaObjekKota === "undefined") return false;
        const val = String(d.value || "").trim().toLowerCase();
        const pBox = new THREE.Box3().setFromCenterAndSize(player.position, new THREE.Vector3(1.4, 2.2, 1.4));
        return semuaObjekKota.some(m => {
          if (!m.visible) return false;
          const cocok = d.filterType === "tag"
            ? String((m.userData.rbx && m.userData.rbx.tags) || "").toLowerCase().includes(val)
            : String(m.userData.folder || "Folder Utama").toLowerCase() === val;
          return cocok && pBox.intersectsBox(new THREE.Box3().setFromObject(m));
        });
      }
    },
// =========================================================
// ULTIMATE STUDIO SUITE V3: FLOW, FISIKA, PROMPT, MP & PRESET (KOTAK 1/6)
// Tempel paling bawah di file Node & Event Studio
// =========================================================
(function initUltimateNodeSuiteV3() {
  const _v3CdMap = new Map();
  const _v3FlipMap = new Map();
  const _v3AttachedObjs = new Map();
  const _v3LiveWires = new Map();

  function v3FindObj(nama) {
    if (!nama) return null;
    const clean = String(nama).trim();
    if (clean.toLowerCase() === "player" && typeof player !== "undefined") return player;
    if (typeof daftarNpcPlot !== "undefined") {
      const npc = daftarNpcPlot.find(n => n.nama === clean || n.id === clean);
      if (npc && npc.mesh) return npc.mesh;
    }
    if (typeof semuaObjekKota !== "undefined") {
      return semuaObjekKota.find(m => (m.userData.namaCustom || m.userData.jenis) === clean) || null;
    }
    return null;
  }

  const V3_SPECS = {
    // 1. FLOW CONTROL
    fl_loop: {
      cat: "action", title: "Flow: Repeat / For-Loop (N Kali)",
      defData: { count: 5, delayMs: 150, idxVar: "LoopIndex" },
      outputs: [{ id: "out_0", label: "Tiap Putaran" }, { id: "out_1", label: "Selesai" }],
      runAsync: (graph, nd) => {
        const d = nd.data || {};
        const total = Math.max(1, Math.min(50, parseInt(d.count, 10) || 5));
        const jeda = Math.max(0, Number(d.delayMs) || 0);
        let i = 0;
        const step = () => {
          if (typeof modeDev !== "undefined" && modeDev) return;
          if (i < total) {
            i++;
            if (typeof sceneVars !== "undefined" && d.idxVar) sceneVars[d.idxVar] = i;
            window.jalankanRantaiEkspansi(graph, nd.id, "out_0", 1);
            if (jeda > 0) setTimeout(step, jeda);
            else step();
          } else {
            window.jalankanRantaiEkspansi(graph, nd.id, "out_1", 1);
          }
        };
        step();
      }
    },
    fl_sequence: {
      cat: "action", title: "Flow: Sequence (Pecah 3 Jalur)",
      defData: {},
      outputs: [{ id: "out_0", label: "Jalur 1" }, { id: "out_1", label: "Jalur 2" }, { id: "out_2", label: "Jalur 3" }],
      runAsync: (graph, nd) => {
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", 1);
        window.jalankanRantaiEkspansi(graph, nd.id, "out_1", 1);
        window.jalankanRantaiEkspansi(graph, nd.id, "out_2", 1);
      }
    },
    fl_cooldown: {
      cat: "condition", title: "Flow: Cooldown / Anti-Spam Gate",
      defData: { sec: 2.0 },
      outputs: [{ id: "out_0", label: "Siap (Pass)" }, { id: "out_1", label: "Cooldown" }],
      eval: (d, nd) => {
        const now = performance.now();
        const readyAt = _v3CdMap.get(nd.id) || 0;
        if (now < readyAt) return false;
        _v3CdMap.set(nd.id, now + Math.max(0.1, Number(d.sec) || 2) * 1000);
        return true;
      }
    },
    fl_flipflop: {
      cat: "condition", title: "Flow: Toggle Flip-Flop (A / B)",
      defData: {},
      outputs: [{ id: "out_0", label: "Jalur A (ON)" }, { id: "out_1", label: "Jalur B (OFF)" }],
      eval: (d, nd) => {
        const next = !_v3FlipMap.get(nd.id);
        _v3FlipMap.set(nd.id, next);
        return next;
      }
    },

    // 2. INTERAKSI DUNIA & FISIKA 3D
    cd_raycast_los: {
      cat: "condition", title: "Cek: Line-of-Sight (Terlihat NPC/Objek)",
      defData: { observer: "NPC #1", maxDist: 25 },
      outputs: [{ id: "out_0", label: "Terlihat" }, { id: "out_1", label: "Terhalang" }],
      eval: d => {
        const obs = v3FindObj(d.observer);
        if (!obs || typeof player === "undefined" || typeof semuaObjekKota === "undefined") return false;
        const pFrom = obs.position.clone().add(new THREE.Vector3(0, 1.2, 0));
        const pTo = player.position.clone().add(new THREE.Vector3(0, 1.0, 0));
        const dist = pFrom.distanceTo(pTo);
        if (dist > (Number(d.maxDist) || 25)) return false;
        const ray = new THREE.Raycaster(pFrom, pTo.clone().sub(pFrom).normalize(), 0.2, dist - 0.3);
        const dinding = semuaObjekKota.filter(o => o !== obs && o.visible && o.userData.collision);
        return ray.intersectObjects(dinding, false).length === 0;
      }
    },
    cd_touch_group: {
      cat: "condition", title: "Cek: Menyentuh Objek di Folder / Tag",
      defData: { filterType: "folder", value: "Folder Utama" },
      outputs: [{ id: "out_0", label: "True" }, { id: "out_1", label: "False" }],
      eval: d => {
        if (typeof player === "undefined" || typeof semuaObjekKota === "undefined") return false;
        const val = String(d.value || "").trim().toLowerCase();
        const pBox = new THREE.Box3().setFromCenterAndSize(player.position, new THREE.Vector3(1.4, 2.2, 1.4));
        return semuaObjekKota.some(m => {
          if (!m.visible) return false;
          const cocok = d.filterType === "tag"
            ? String((m.userData.rbx && m.userData.rbx.tags) || "").toLowerCase().includes(val)
            : String(m.userData.folder || "Folder Utama").toLowerCase() === val;
          return cocok && pBox.intersectsBox(new THREE.Box3().setFromObject(m));
        });
      }
    },
// =========================================================
// ULTIMATE STUDIO SUITE V3: AVATAR, PROMPT, UI 3D & MP (KOTAK 2/6)
// =========================================================
    ac_attach_player: {
      cat: "action", title: "Act: Tempel / Lepas Objek ke Pemain",
      defData: { targetName: "Kotak1", mode: "attach", slot: "handR" },
      outputs: [{ id: "out_0", label: "Next" }],
      run: d => {
        const obj = v3FindObj(d.targetName);
        if (!obj || typeof player === "undefined") return;
        if (d.mode === "detach") {
          _v3AttachedObjs.delete(obj);
          obj.userData.anchored = false;
          return;
        }
        obj.userData.anchored = true;
        obj.userData.collision = false;
        _v3AttachedObjs.set(obj, d.slot || "handR");
      }
    },

    // 3. INPUT PROMPT & AVATAR DINAMIS
    ac_input_prompt: {
      cat: "action", title: "Act: Popup Input Jawaban / PIN",
      defData: { title: "Masukkan Kode PIN:", varName: "InputUser", expected: "1234" },
      outputs: [{ id: "out_0", label: "Cocok (Benar)" }, { id: "out_1", label: "Salah / Batal" }],
      runAsync: (graph, nd) => {
        const d = nd.data || {};
        let pop = document.getElementById("nl-v3-prompt-box");
        if (!pop) {
          pop = document.createElement("div");
          pop.id = "nl-v3-prompt-box";
          pop.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:320px;max-width:90vw;background:rgba(15,23,42,0.97);border:2px solid #38bdf8;border-radius:14px;padding:16px;z-index:99998;color:#f8fafc;display:grid;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,0.9);";
          document.body.appendChild(pop);
        }
        pop.innerHTML =
          "<b style='color:#38bdf8;font-size:13px;'>" + (d.title || "Masukkan Jawaban:") + "</b>" +
          "<input type='text' id='nl-v3-prompt-in' placeholder='Ketik di sini...' style='margin:0;padding:8px;'>" +
          "<div style='display:grid;grid-template-columns:1fr 1fr;gap:6px;'>" +
          "<button type='button' id='nl-v3-prompt-ok' class='btn-hijau' style='margin:0;'>Kirim</button>" +
          "<button type='button' id='nl-v3-prompt-no' class='btn-merah' style='margin:0;'>Batal</button></div>";
        pop.style.display = "grid";
        const inp = document.getElementById("nl-v3-prompt-in");
        inp.focus();

        const selesai = isOk => {
          pop.style.display = "none";
          window.jalankanRantaiEkspansi(graph, nd.id, isOk ? "out_0" : "out_1", 1);
        };
        document.getElementById("nl-v3-prompt-ok").onclick = () => {
          const val = inp.value.trim();
          if (typeof sceneVars !== "undefined" && d.varName) sceneVars[d.varName] = val;
          const exp = String(d.expected || "").trim();
          selesai(!exp || val.toLowerCase() === exp.toLowerCase());
        };
        document.getElementById("nl-v3-prompt-no").onclick = () => selesai(false);
      }
    },
    ac_avatar_mod: {
      cat: "action", title: "Act: Ubah Warna & Skala Avatar",
      defData: { part: "torso", color: "#ef4444", scaleH: 1.0, scaleW: 1.0 },
      outputs: [{ id: "out_0", label: "Next" }],
      run: d => {
        if (typeof window.rbxAvatarCfg === "undefined") return;
        const cfg = window.rbxAvatarCfg;
        if (d.part === "all") Object.keys(cfg.colors).forEach(k => { cfg.colors[k] = d.color; });
        else if (cfg.colors[d.part] !== undefined) cfg.colors[d.part] = d.color;
        if (Number(d.scaleH) > 0) cfg.scale.height = Math.max(0.4, Math.min(3, Number(d.scaleH)));
        if (Number(d.scaleW) > 0) cfg.scale.width = Math.max(0.4, Math.min(3, Number(d.scaleW)));
        if (typeof window.terapkanRbxAvatarKePlayer === "function") window.terapkanRbxAvatarKePlayer();
      }
    },
    ac_avatar_equip: {
      cat: "action", title: "Act: Pasang / Lepas Aksesori Avatar",
      defData: { slot: "hat", itemId: "hat_crown" },
      outputs: [{ id: "out_0", label: "Next" }],
      run: d => {
        if (typeof window.rbxAvatarCfg === "undefined") return;
        if (d.itemId && d.itemId !== "None" && typeof window.unlockAvatarAccessory === "function") {
          window.unlockAvatarAccessory(d.itemId, d.itemId);
        }
        window.rbxAvatarCfg.accessories[d.slot || "hat"] = d.itemId || "None";
        if (typeof window.terapkanRbxAvatarKePlayer === "function") window.terapkanRbxAvatarKePlayer();
      }
    },

    // 4. UI 3D & MULTIPLAYER BROADCAST
    ac_ui3d_hp: {
      cat: "action", title: "Act: Ubah Teks & HP Bar UI 3D",
      defData: { teksMatch: "HP", newText: "BOSS HP", hpVal: 80, maxHp: 100 },
      outputs: [{ id: "out_0", label: "Next" }],
      run: d => {
        if (typeof g3Baca !== "function" || typeof g3Simpan !== "function") return;
        const list = g3Baca();
        const key = String(d.teksMatch || "").toLowerCase();
        let ubah = false;
        list.forEach(it => {
          if (!key || String(it.teks || "").toLowerCase().includes(key) || it.id === d.teksMatch) {
            if (d.newText) it.teks = d.newText;
            it.hp = Number(d.hpVal) || 0;
            if (Number(d.maxHp) > 0) it.maxHp = Number(d.maxHp);
            ubah = true;
          }
        });
        if (ubah) g3Simpan(list);
      }
    },
    ev_mp_signal: {
      cat: "event", title: "Ev: Terima Sinyal Multiplayer",
      defData: { signalName: "MulaiRonde" },
      outputs: [{ id: "out_0", label: "Next" }]
    },
    ac_mp_broadcast: {
      cat: "action", title: "Act: Kirim Sinyal ke Semua Pemain",
      defData: { signalName: "MulaiRonde" },
      outputs: [{ id: "out_0", label: "Next" }],
      run: d => {
        const sig = String(d.signalName || "").trim();
        if (!sig) return;
        if (typeof window.kirimEventMultiplayer === "function") window.kirimEventMultiplayer("node_signal", { signalName: sig });
        picuSinyalMpLokal(sig);
      }
    }
  };
// =========================================================
// ULTIMATE STUDIO SUITE V3: LIVE WIRE DEBUGGER & MP SYNC (KOTAK 3/6)
// =========================================================
  function picuSinyalMpLokal(signalName) {
    if ((typeof modeDev !== "undefined" && modeDev) || !Array.isArray(window.daftarDialogGraph)) return;
    window.daftarDialogGraph.forEach(g => {
      if (g.aktif === false) return;
      (g.nodes || []).forEach(nd => {
        if (nd.type === "ev_mp_signal" && String((nd.data && nd.data.signalName) || "").trim() === signalName) {
          window.jalankanRantaiEkspansi(g, nd.id, "out_0", 0);
        }
      });
    });
  }

  // Dengarkan sinyal Node dari pemain lain via Firebase
  let _v3MpSubPid = null;
  setInterval(() => {
    const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
    if (!pid || pid === _v3MpSubPid || typeof firebase === "undefined" || !firebase.database) return;
    _v3MpSubPid = pid;
    firebase.database().ref("social_hub_live/" + pid + "/events").on("child_added", snap => {
      const ev = snap.val();
      if (ev && ev.type === "node_signal" && ev.data && ev.data.signalName) {
        picuSinyalMpLokal(ev.data.signalName);
      }
    });
  }, 1500);

  // Update posisi objek yang di-Attach ke pemain tiap frame
  (function loopAttachObjekV3() {
    requestAnimationFrame(loopAttachObjekV3);
    if (_v3AttachedObjs.size === 0 || typeof player === "undefined") return;
    const yaw = player.rotation.y;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);

    _v3AttachedObjs.forEach((slot, obj) => {
      if (!obj || !obj.parent) { _v3AttachedObjs.delete(obj); return; }
      if (slot === "head") {
        obj.position.set(player.position.x, player.position.y + 1.85, player.position.z);
      } else if (slot === "back") {
        obj.position.set(player.position.x - fx * 0.65, player.position.y + 0.35, player.position.z - fz * 0.65);
      } else {
        obj.position.set(player.position.x + rx * 0.7 + fx * 0.5, player.position.y + 0.25, player.position.z + rz * 0.7 + fz * 0.5);
      }
      obj.rotation.y = yaw;
    });
  })();

  // Hook Eksekutor Utama + Rekam Kilatan Kabel (Live Wire Debugger)
  const _prevChainV3 = window.jalankanRantaiEkspansi;
  window.jalankanRantaiEkspansi = function (graph, fromNodeId, portId = "out_0", depth = 0) {
    if (!graph || depth > 40) return;
    const wire = graph.wires.find(w => w.fromNode === fromNodeId && w.fromPort === portId);
    if (!wire) return;

    // Tandai kabel ini menyala selama 650ms untuk Live Wire Debugger
    _v3LiveWires.set(wire.fromNode + ":" + wire.fromPort, performance.now() + 650);

    const nd = graph.nodes.find(n => n.id === wire.toNode);
    if (!nd) return;

    const spec = V3_SPECS[nd.type];
    if (spec) {
      const d = nd.data || {};
      if (spec.runAsync) {
        spec.runAsync(graph, nd);
      } else if (spec.cat === "condition") {
        let ok = false;
        try { ok = !!spec.eval(d, nd); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, ok ? "out_0" : "out_1", depth + 1);
      } else if (spec.cat === "action") {
        try { spec.run(d, nd); } catch (e) {}
        window.jalankanRantaiEkspansi(graph, nd.id, "out_0", depth + 1);
      }
      return;
    }

    if (typeof _prevChainV3 === "function") _prevChainV3(graph, fromNodeId, portId, depth);
  };
// =========================================================
// ULTIMATE STUDIO SUITE V3: DROPDOWN & PRESET TOOLBAR (KOTAK 5/6)
// =========================================================
  function pasangMenuV3DanPreset() {
    const subbar = document.querySelector("#node-logic-studio-modal .nl-subbar");
    const selEv = document.getElementById("nl-add-ev");
    const selCd = document.getElementById("nl-add-cd");
    const selAc = document.getElementById("nl-add-ac");
    if (!subbar || !selEv || !selCd || !selAc || subbar.dataset.v3Ready === "1") return;
    subbar.dataset.v3Ready = "1";

    const daftarKelompok = [
      { sel: selEv, label: "★ Multiplayer Event", keys: ["ev_mp_signal"] },
      { sel: selCd, label: "★ Flow & Fisika 3D", keys: ["fl_cooldown", "fl_flipflop", "cd_raycast_los", "cd_touch_group"] },
      { sel: selAc, label: "★ Flow, Avatar, UI 3D & MP", keys: ["fl_loop", "fl_sequence", "ac_attach_player", "ac_input_prompt", "ac_avatar_mod", "ac_avatar_equip", "ac_ui3d_hp", "ac_mp_broadcast"] }
    ];

    daftarKelompok.forEach(grp => {
      const og = document.createElement("optgroup");
      og.label = grp.label;
      grp.keys.forEach(k => {
        const sp = V3_SPECS[k];
        if (!sp) return;
        const opt = document.createElement("option");
        opt.value = k;
        opt.textContent = sp.title.replace(/^(Ev|Cek|Act|Flow):\s*/, "");
        og.appendChild(opt);
      });
      grp.sel.appendChild(og);

      grp.sel.addEventListener("change", e => {
        const sp = V3_SPECS[e.target.value];
        if (!sp) return;
        e.stopImmediatePropagation();
        const key = e.target.value;
        e.target.value = "";
        const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
        if (!g) return;
        g.nodes.push({
          id: "nd_" + Date.now() + "_" + Math.floor(Math.random() * 999),
          cat: sp.cat,
          type: key,
          x: 160 + Math.round(Math.random() * 50),
          y: 100 + Math.round(Math.random() * 50),
          data: JSON.parse(JSON.stringify(sp.defData)),
          outputs: JSON.parse(JSON.stringify(sp.outputs))
        });
        if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
        if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
      }, true);
    });

    // Dropdown Template Preset 1-Klik di Toolbar
    const selPreset = document.createElement("select");
    selPreset.className = "nl-sel";
    selPreset.style.cssText = "border-color:#facc15;color:#facc15;font-weight:700;";
    selPreset.innerHTML =
      "<option value=''>⚡ Template Siap Pakai</option>" +
      "<option value='toko'>Sistem Toko NPC ($200)</option>" +
      "<option value='pin_door'>Pintu Kode PIN (1234)</option>" +
      "<option value='gacha_box'>Mesin Gacha 3 Jalur</option>";

    selPreset.onchange = () => {
      const tpl = V3_PRESET_TEMPLATES[selPreset.value];
      selPreset.value = "";
      if (!tpl || !Array.isArray(window.daftarDialogGraph)) return;
      const uid = Date.now();
      const baru = {
        id: "graph_" + uid,
        nama: tpl.nama,
        aktif: true,
        nodes: JSON.parse(JSON.stringify(tpl.nodes)),
        wires: JSON.parse(JSON.stringify(tpl.wires))
      };
      window.daftarDialogGraph.push(baru);
      window.dialogGraphAktifId = baru.id;
      if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
      if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
    };
    subbar.appendChild(selPreset);
  }
// =========================================================
// ULTIMATE STUDIO SUITE V3: INSPECTOR OTOMATIS (KOTAK 6/6)
// =========================================================
  const V3_FIELD_LABELS = {
    count: ["Jumlah Pengulangan (1-50)", "number"],
    delayMs: ["Jeda Antar Putaran (ms)", "number"],
    idxVar: ["Simpan Urutan ke SceneVar", "text"],
    sec: ["Durasi Cooldown (detik)", "number"],
    observer: ["Nama NPC / Objek Pengamat", "target"],
    maxDist: ["Jarak Pandang Maks (m)", "number"],
    filterType: ["Deteksi Berdasarkan", "sel", [["folder", "Folder Outliner"], ["tag", "Tag Properties"]]],
    value: ["Nama Folder / Tag", "text"],
    targetName: ["Nama Objek 3D", "target"],
    mode: ["Aksi Tempel", "sel", [["attach", "Tempel ke Pemain"], ["detach", "Lepaskan"]]],
    slot: ["Posisi Tempel", "sel", [["handR", "Tangan Kanan"], ["head", "Kepala / Topi"], ["back", "Punggung"]]],
    title: ["Judul Popup Input", "text"],
    varName: ["Simpan Jawaban ke SceneVar", "text"],
    expected: ["Jawaban / PIN Benar (kosong=bebas)", "text"],
    part: ["Bagian Tubuh", "sel", [["all", "Seluruh Tubuh"], ["torso", "Baju (Torso)"], ["head", "Kepala"], ["armL", "Tangan Kiri"], ["armR", "Tangan Kanan"], ["legL", "Kaki Kiri"], ["legR", "Kaki Kanan"]]],
    color: ["Warna Baru", "color"],
    scaleH: ["Skala Tinggi (1.0 = Normal)", "number"],
    scaleW: ["Skala Lebar (1.0 = Normal)", "number"],
    itemId: ["ID Aksesori (hat_crown / back_wings / None)", "text"],
    teksMatch: ["Cari Teks / ID UI 3D", "text"],
    newText: ["Teks Baru UI 3D", "text"],
    hpVal: ["Nilai HP Sekarang", "number"],
    maxHp: ["Nilai Max HP", "number"],
    signalName: ["Nama Sinyal Multiplayer", "text"]
  };

  document.addEventListener("click", e => {
    const card = e.target.closest(".nl-card");
    if (!card || e.target.closest("[data-del-nd]")) return;
    const g = typeof window.getGraphAktif === "function" ? window.getGraphAktif() : null;
    const nd = g && g.nodes.find(n => n.id === card.dataset.nodeId);
    const sp = nd && V3_SPECS[nd.type];
    if (!sp) return;

    setTimeout(() => {
      const box = document.getElementById("nl-inspector");
      if (!box) return;
      if (!nd.data) nd.data = JSON.parse(JSON.stringify(sp.defData));
      const d = nd.data;

      const h = card.querySelector(".nl-chead span");
      if (h) h.textContent = sp.title;
      box.innerHTML = "<b style='color:#facc15;'>" + sp.title + "</b>";

      const keys = Object.keys(sp.defData);
      if (keys.length === 0) {
        box.innerHTML += "<div style='color:#94a3b8;font-size:11px;'>Node ini langsung aktif tanpa parameter.</div>";
        return;
      }

      const daftarTarget = Array.of();
      if (typeof daftarNpcPlot !== "undefined") daftarNpcPlot.forEach(n => { if (n.nama) daftarTarget.push(n.nama); });
      if (typeof semuaObjekKota !== "undefined") semuaObjekKota.forEach(m => {
        const nm = m.userData.namaCustom || m.userData.jenis;
        if (nm && !daftarTarget.includes(nm)) daftarTarget.push(nm);
      });

      keys.forEach(key => {
        const meta = V3_FIELD_LABELS[key] || [key, "text"];
        const [label, tipe, opts] = meta;
        const wrap = document.createElement("label");
        wrap.style.cssText = "display:grid;gap:2px;font-size:10.5px;color:#cbd5e1;";
        wrap.innerHTML = "<span>" + label + "</span>";

        const simpan = val => {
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
            op.value = o.at(0); op.textContent = o.at(1);
            if (String(d[key]) === String(o.at(0))) op.selected = true;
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

          if (tipe === "target" && daftarTarget.length > 0) {
            const pick = document.createElement("select");
            pick.style.cssText = "margin:2px 0 0 0;padding:2px 4px;font-size:10px;background:#1e293b;color:#38bdf8;";
            pick.innerHTML = "<option value=''>-- Pilih Cepat --</option>" + daftarTarget.map(nm => "<option value='" + nm + "'>" + nm + "</option>").join("");
            pick.onchange = ev => { if (ev.target.value) { inp.value = ev.target.value; simpan(ev.target.value); } };
            wrap.appendChild(pick);
          }
        }
        box.appendChild(wrap);
      });
    }, 15);
  }, true);

  setInterval(() => {
    const modal = document.getElementById("node-logic-studio-modal");
    if (modal && getComputedStyle(modal).display !== "none") pasangMenuV3DanPreset();
  }, 300);
})();
