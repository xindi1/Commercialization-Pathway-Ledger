const STORAGE_KEY = "commercialization-pathway-ledger-v1";
const THEME_KEY = "commercialization-pathway-ledger-theme-v1";
const EXPORT_KEY = "commercialization-pathway-ledger-last-export-v1";
const CACHE_BUST = "commercialization-pathway-ledger-v2026-06-08-2";

const statusOrder = ["Idea", "Mapped", "Targeting", "Outreach", "Conversation", "Pilot", "Revenue", "Paused"];
const valueMap = { Low: 1, Medium: 2, High: 3 };

const els = {
  snapshotLabel: document.getElementById("snapshotLabel"),
  localLabel: document.getElementById("localLabel"),
  validationCoverage: document.getElementById("validationCoverage"),
  totalPathways: document.getElementById("totalPathways"),
  activePathways: document.getElementById("activePathways"),
  revenuePathways: document.getElementById("revenuePathways"),
  needsContact: document.getElementById("needsContact"),
  ledgerStatus: document.getElementById("ledgerStatus"),
  ledgerNote: document.getElementById("ledgerNote"),
  validationBar: document.getElementById("validationBar"),
  form: document.getElementById("pathwayForm"),
  pathwayId: document.getElementById("pathwayId"),
  toolName: document.getElementById("toolName"),
  pathwayName: document.getElementById("pathwayName"),
  revenueModel: document.getElementById("revenueModel"),
  pathwayStatus: document.getElementById("pathwayStatus"),
  potential: document.getElementById("potential"),
  difficulty: document.getElementById("difficulty"),
  evidence: document.getElementById("evidence"),
  targetContacts: document.getElementById("targetContacts"),
  primaryUser: document.getElementById("primaryUser"),
  buyer: document.getElementById("buyer"),
  champion: document.getElementById("champion"),
  knownContacts: document.getElementById("knownContacts"),
  nextContactType: document.getElementById("nextContactType"),
  nextAction: document.getElementById("nextAction"),
  notes: document.getElementById("notes"),
  resetBtn: document.getElementById("resetBtn"),
  commercialMeters: document.getElementById("commercialMeters"),
  pathwayFilter: document.getElementById("pathwayFilter"),
  pathwaysList: document.getElementById("pathwaysList"),
  pathwayTemplate: document.getElementById("pathwayTemplate"),
  pathwayCountLabel: document.getElementById("pathwayCountLabel"),
  exportBtn: document.getElementById("exportBtn"),
  importFile: document.getElementById("importFile"),
  clearAllBtn: document.getElementById("clearAllBtn"),
  themeToggle: document.getElementById("themeToggle"),
  lastExportLabel: document.getElementById("lastExportLabel")
};

let pathways = loadPathways();
initialize();

function initialize() {
  applyTheme();
  renderLastExport();
  renderAll();

  els.form.addEventListener("submit", handleSubmit);
  els.resetBtn.addEventListener("click", resetForm);
  els.pathwayFilter.addEventListener("change", renderPathways);
  els.exportBtn.addEventListener("click", exportData);
  els.importFile.addEventListener("change", importData);
  els.clearAllBtn.addEventListener("click", clearAll);
  els.themeToggle.addEventListener("click", toggleTheme);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("service-worker.js").then((registration) => registration.update()).catch(console.error);
    });
  }
}

function loadPathways() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Could not load pathways", error);
    return [];
  }
}

function savePathways() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(pathways));
}

function newId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "p-" + Date.now() + "-" + Math.random().toString(16).slice(2);
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function createPathway(overrides = {}) {
  const now = new Date().toISOString();
  return {
    id: overrides.id || newId(),
    toolName: (overrides.toolName ?? els.toolName.value).trim() || "Unassigned Tool",
    pathwayName: (overrides.pathwayName ?? els.pathwayName.value).trim() || "Unnamed Pathway",
    revenueModel: overrides.revenueModel || els.revenueModel.value,
    status: overrides.status || els.pathwayStatus.value,
    potential: overrides.potential || els.potential.value,
    difficulty: overrides.difficulty || els.difficulty.value,
    evidence: Number(overrides.evidence ?? els.evidence.value),
    targetContacts: Number((overrides.targetContacts ?? els.targetContacts.value) || 0),
    primaryUser: (overrides.primaryUser ?? els.primaryUser.value).trim(),
    buyer: (overrides.buyer ?? els.buyer.value).trim(),
    champion: (overrides.champion ?? els.champion.value).trim(),
    knownContacts: (overrides.knownContacts ?? els.knownContacts.value).trim(),
    nextContactType: (overrides.nextContactType ?? els.nextContactType.value).trim(),
    nextAction: (overrides.nextAction ?? els.nextAction.value).trim(),
    notes: (overrides.notes ?? els.notes.value).trim(),
    createdAt: overrides.createdAt || now,
    updatedAt: now,
    lastTouched: overrides.lastTouched || todayKey()
  };
}

function handleSubmit(event) {
  event.preventDefault();
  const existingId = els.pathwayId.value || null;
  const existing = existingId ? pathways.find((p) => p.id === existingId) : null;
  const pathway = createPathway({
    id: existingId || undefined,
    createdAt: existing?.createdAt,
    lastTouched: existing?.lastTouched || todayKey()
  });

  if (existingId) {
    pathways = pathways.map((item) => item.id === existingId ? pathway : item);
    showToast("Pathway updated.");
  } else {
    pathways.unshift(pathway);
    showToast("Pathway saved.");
  }

  savePathways();
  resetForm();
  renderAll();
}

function resetForm() {
  els.form.reset();
  els.pathwayId.value = "";
  els.pathwayStatus.value = "Mapped";
  els.potential.value = "Medium";
  els.difficulty.value = "Medium";
  els.evidence.value = "0";
  els.targetContacts.value = "5";
}

function summarize() {
  const total = pathways.length;
  const active = pathways.filter((p) => ["Targeting", "Outreach", "Conversation", "Pilot"].includes(p.status)).length;
  const revenue = pathways.filter((p) => p.status === "Revenue" || Number(p.evidence) >= 5).length;
  const validated = pathways.filter((p) => Number(p.evidence) >= 3).length;
  const needsContact = pathways.filter((p) => !p.knownContacts.trim() || !p.nextContactType.trim()).length;
  const highPotential = pathways.filter((p) => p.potential === "High").length;
  const lowDifficulty = pathways.filter((p) => p.difficulty === "Low").length;
  const withNextAction = pathways.filter((p) => p.nextAction.trim()).length;
  return { total, active, revenue, validated, needsContact, highPotential, lowDifficulty, withNextAction };
}

function renderAll() {
  renderSnapshot();
  renderMeters();
  renderPathways();
}

function renderSnapshot() {
  const s = summarize();
  const pct = s.total ? Math.round((s.validated / s.total) * 100) : 0;

  els.snapshotLabel.textContent = `${s.total} ${s.total === 1 ? "pathway" : "pathways"}`;
  els.localLabel.textContent = `Last updated: ${todayKey()} · Stored on this device`;
  els.totalPathways.textContent = s.total;
  els.activePathways.textContent = s.active;
  els.revenuePathways.textContent = s.revenue;
  els.needsContact.textContent = s.needsContact;
  els.validationCoverage.textContent = `${pct}%`;
  els.validationBar.style.width = `${pct}%`;

  if (s.total === 0) {
    els.ledgerStatus.textContent = "Empty";
    els.ledgerNote.textContent = "Start by adding one pathway for one tool.";
  } else if (s.needsContact > Math.max(1, s.total / 2)) {
    els.ledgerStatus.textContent = "Needs Humans";
    els.ledgerNote.textContent = "Many pathways lack known contacts or a next contact type.";
  } else if (s.validated === 0) {
    els.ledgerStatus.textContent = "Mapped, Not Validated";
    els.ledgerNote.textContent = "Pathways exist. Now increase evidence through conversations.";
  } else if (s.revenue > 0) {
    els.ledgerStatus.textContent = "Revenue Signal";
    els.ledgerNote.textContent = "At least one pathway has reached revenue or equivalent evidence.";
  } else {
    els.ledgerStatus.textContent = "Commercialization Active";
    els.ledgerNote.textContent = "Pathways are mapped and some have evidence.";
  }
}

function renderMeters() {
  const s = summarize();
  const rows = [
    { label: "Validated Pathways", value: s.validated, max: s.total, row: "conversation" },
    { label: "Active Pathways", value: s.active, max: s.total, row: "outreach" },
    { label: "Revenue Pathways", value: s.revenue, max: s.total, row: "revenue" },
    { label: "High Potential", value: s.highPotential, max: s.total, row: "pilot" },
    { label: "Low Difficulty", value: s.lowDifficulty, max: s.total, row: "outreach" },
    { label: "With Next Action", value: s.withNextAction, max: s.total, row: "conversation" },
    { label: "Needs Contact", value: s.needsContact, max: s.total, row: "outreach" }
  ];

  els.commercialMeters.innerHTML = rows.map((row) => {
    const pct = row.max ? Math.round((row.value / row.max) * 100) : 0;
    return `<div class="bar-row" data-row="${row.row}">
      <div class="bar-top"><strong>${escapeHTML(row.label)}</strong><span>${row.value} · ${pct}%</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
    </div>`;
  }).join("");
}

function pathwayScore(p) {
  const potential = valueMap[p.potential] || 2;
  const difficulty = valueMap[p.difficulty] || 2;
  const evidence = Number(p.evidence || 0);
  const contactBonus = p.knownContacts.trim() ? 1 : 0;
  const actionBonus = p.nextAction.trim() ? 1 : 0;
  return (potential * 3) + (evidence * 2) + contactBonus + actionBonus - difficulty;
}

function getFilteredPathways() {
  const filter = els.pathwayFilter.value;
  let list = [...pathways];

  if (filter === "needs-contact") list = list.filter((p) => !p.knownContacts.trim() || !p.nextContactType.trim());
  if (filter === "active") list = list.filter((p) => ["Targeting", "Outreach", "Conversation", "Pilot"].includes(p.status));
  if (filter === "revenue") list = list.filter((p) => p.status === "Revenue" || Number(p.evidence) >= 5);

  if (filter === "highest") return list.sort((a, b) => pathwayScore(b) - pathwayScore(a));
  if (filter === "evidence") return list.sort((a, b) => Number(b.evidence || 0) - Number(a.evidence || 0));
  if (filter === "fastest") return list.sort((a, b) => (valueMap[a.difficulty] || 2) - (valueMap[b.difficulty] || 2) || pathwayScore(b) - pathwayScore(a));

  return list.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}

function renderPathways() {
  const list = getFilteredPathways();
  els.pathwaysList.innerHTML = "";
  els.pathwayCountLabel.textContent = `${list.length} ${list.length === 1 ? "pathway" : "pathways"}${els.pathwayFilter.value === "all" ? "" : " shown"}`;

  if (!list.length) {
    els.pathwaysList.innerHTML = `<div class="empty">No pathways for this view.</div>`;
    return;
  }

  list.forEach((pathway) => {
    const node = els.pathwayTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.status = pathway.status || "Mapped";
    node.querySelector(".entry-title").textContent = `${pathway.toolName} · ${pathway.pathwayName}`;
    node.querySelector(".entry-meta").textContent = `${pathway.revenueModel} · ${pathway.status} · Evidence ${pathway.evidence}/5 · ${pathway.potential} potential · ${pathway.difficulty} difficulty`;
    const parts = [];
    if (pathway.buyer) parts.push(`Buyer: ${pathway.buyer}`);
    if (pathway.champion) parts.push(`Champion: ${pathway.champion}`);
    if (pathway.knownContacts) parts.push(`Known: ${pathway.knownContacts}`);
    if (pathway.nextContactType) parts.push(`Next contact: ${pathway.nextContactType}`);
    if (pathway.nextAction) parts.push(`Next: ${pathway.nextAction}`);
    node.querySelector(".entry-note").textContent = parts.join(" · ") || "No contact/action details set.";
    node.querySelector(".score-pill").textContent = pathwayScore(pathway);
    node.querySelector(".advance-pathway").addEventListener("click", () => advancePathway(pathway.id));
    node.querySelector(".touch-pathway").addEventListener("click", () => touchPathway(pathway.id));
    node.querySelector(".edit-pathway").addEventListener("click", () => editPathway(pathway.id));
    node.querySelector(".delete-pathway").addEventListener("click", () => deletePathway(pathway.id));
    els.pathwaysList.appendChild(node);
  });
}

function advancePathway(id) {
  pathways = pathways.map((p) => {
    if (p.id !== id) return p;
    const currentIndex = Math.max(0, statusOrder.indexOf(p.status));
    const next = statusOrder[Math.min(statusOrder.length - 1, currentIndex + 1)] || p.status;
    let nextEvidence = Number(p.evidence);
    if (next === "Conversation") nextEvidence = Math.max(nextEvidence, 3);
    if (next === "Pilot") nextEvidence = Math.max(nextEvidence, 4);
    if (next === "Revenue") nextEvidence = 5;
    return { ...p, status: next, evidence: nextEvidence, updatedAt: new Date().toISOString(), lastTouched: todayKey() };
  });
  savePathways();
  renderAll();
  showToast("Pathway advanced.");
}

function touchPathway(id) {
  pathways = pathways.map((p) => p.id === id ? { ...p, updatedAt: new Date().toISOString(), lastTouched: todayKey() } : p);
  savePathways();
  renderAll();
  showToast("Pathway touched.");
}

function editPathway(id) {
  const p = pathways.find((x) => x.id === id);
  if (!p) return;
  els.pathwayId.value = p.id;
  els.toolName.value = p.toolName || "";
  els.pathwayName.value = p.pathwayName || "";
  els.revenueModel.value = p.revenueModel || "Subscription";
  els.pathwayStatus.value = p.status || "Mapped";
  els.potential.value = p.potential || "Medium";
  els.difficulty.value = p.difficulty || "Medium";
  els.evidence.value = String(p.evidence ?? 0);
  els.targetContacts.value = String(p.targetContacts ?? 5);
  els.primaryUser.value = p.primaryUser || "";
  els.buyer.value = p.buyer || "";
  els.champion.value = p.champion || "";
  els.knownContacts.value = p.knownContacts || "";
  els.nextContactType.value = p.nextContactType || "";
  els.nextAction.value = p.nextAction || "";
  els.notes.value = p.notes || "";
  document.querySelector(".quick-panel").scrollIntoView({ behavior: "smooth", block: "start" });
}

function deletePathway(id) {
  if (!confirm("Delete this commercialization pathway?")) return;
  pathways = pathways.filter((p) => p.id !== id);
  savePathways();
  renderAll();
  showToast("Pathway deleted.");
}

function exportData() {
  const exportedAt = new Date().toISOString();
  const payload = {
    app: "Commercialization Pathway Ledger",
    version: CACHE_BUST,
    exportedAt,
    localDateAtExport: todayKey(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Local",
    pathways
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `commercialization-pathway-ledger-export-${todayKey()}.json`;
  link.click();
  URL.revokeObjectURL(url);
  localStorage.setItem(EXPORT_KEY, exportedAt);
  renderLastExport();
  showToast(`Exported ${pathways.length} ${pathways.length === 1 ? "pathway" : "pathways"}.`);
}

function importData(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const imported = Array.isArray(parsed) ? parsed : parsed.pathways;
      if (!Array.isArray(imported)) throw new Error("No pathways array found.");
      const ids = new Set(pathways.map((p) => p.id));
      const added = [];
      imported.forEach((item) => {
        const normalized = normalizeImportedPathway(item);
        if (!ids.has(normalized.id)) {
          added.push(normalized);
          ids.add(normalized.id);
        }
      });
      pathways = [...added, ...pathways];
      savePathways();
      renderAll();
      showToast(`Import complete. Added ${added.length} ${added.length === 1 ? "pathway" : "pathways"}.`);
    } catch (err) {
      showToast("Import failed. Check JSON format.");
      console.error(err);
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function normalizeImportedPathway(p) {
  const now = new Date().toISOString();
  return {
    id: p.id || newId(),
    toolName: p.toolName || p.tool || "Unassigned Tool",
    pathwayName: p.pathwayName || p.name || "Unnamed Pathway",
    revenueModel: p.revenueModel || "Other",
    status: statusOrder.includes(p.status) ? p.status : "Mapped",
    potential: ["Low", "Medium", "High"].includes(p.potential) ? p.potential : "Medium",
    difficulty: ["Low", "Medium", "High"].includes(p.difficulty) ? p.difficulty : "Medium",
    evidence: Number(p.evidence || 0),
    targetContacts: Number(p.targetContacts || 5),
    primaryUser: p.primaryUser || "",
    buyer: p.buyer || "",
    champion: p.champion || "",
    knownContacts: p.knownContacts || "",
    nextContactType: p.nextContactType || "",
    nextAction: p.nextAction || "",
    notes: p.notes || "",
    createdAt: p.createdAt || now,
    updatedAt: p.updatedAt || now,
    lastTouched: p.lastTouched || todayKey()
  };
}

function clearAll() {
  if (!confirm("Clear all commercialization pathways from this device?")) return;
  pathways = [];
  savePathways();
  renderAll();
  showToast("All pathways cleared.");
}

function applyTheme() {
  const theme = localStorage.getItem(THEME_KEY);
  document.body.classList.toggle("dark", theme === "dark");
  els.themeToggle.textContent = theme === "dark" ? "◐" : "☼";
}

function toggleTheme() {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  els.themeToggle.textContent = isDark ? "◐" : "☼";
}

function renderLastExport() {
  const stamp = localStorage.getItem(EXPORT_KEY);
  els.lastExportLabel.textContent = stamp ? `Last export: ${stamp.slice(0,10)} ${stamp.slice(11,16)}` : "Last export: never";
}

function showToast(message) {
  const old = document.querySelector(".toast");
  if (old) old.remove();
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2200);
}

function escapeHTML(value) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" };
  return String(value ?? "").replace(/[&<>'"]/g, (char) => map[char]);
}
