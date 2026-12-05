const STORAGE_KEY = "trainer_state";
const LEGACY_KEY = "landmacht_rangen_trainer_v1";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function isValidState(s) {
  return !!s && typeof s.units === "object" && Object.values(s.units).every(
    (u) => u && Array.isArray(u.subcategories) && (Array.isArray(u.items) || Array.isArray(u.ranks))
  );
}

// Normalises any saved/imported state (v1 used "ranks" + "svgFile") to the current shape.
function migrateState(raw) {
  const state = { version: raw.version || 1, units: {} };
  for (const [id, u] of Object.entries(raw.units)) {
    state.units[id] = {
      id: u.id || id,
      name: u.name || id,
      subcategories: [...u.subcategories],
      items: (u.items || u.ranks).map((it) => ({
        id: it.id,
        name: it.name || "",
        salutation: it.salutation || "",
        subcat: it.subcat || u.subcategories[0] || "",
        image: it.image || (it.svgFile ? `img/svg/${it.svgFile}` : ""),
        customSrc: it.customSrc || ""
      }))
    };
  }
  return state;
}

// One-time upgrade: add default units/items that are missing, refresh paths of untouched built-in items.
function mergeDefaults(state) {
  const defs = createDefaultState();
  for (const [id, du] of Object.entries(defs.units)) {
    const su = state.units[id];
    if (!su) { state.units[id] = du; continue; }
    for (const di of du.items) {
      const si = su.items.find((x) => x.id === di.id);
      if (!si) su.items.push(di);
      else if (!si.customSrc) si.image = di.image;
    }
  }
  state.version = DATA_VERSION;
  return state;
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    if (!isValidState(parsed)) return createDefaultState();
    let state = migrateState(parsed);
    if (state.version < DATA_VERSION) {
      state = mergeDefaults(state);
      saveStore(state);
    }
    return state;
  } catch {
    return createDefaultState();
  }
}

function saveStore(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    alert("Opslaan mislukt (opslag vol?). Gebruik kleinere afbeeldingen of zet ze in de map img/ en exporteer een JSON-backup.");
    return false;
  }
}

function getRankImageSrc(item) {
  return item.customSrc || item.image || "";
}
