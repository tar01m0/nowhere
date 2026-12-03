export const GEARS = Object.freeze({
  helmet: { label: '補強ヘルメット', credits: 30, materials: { plate: 2, wire: 1 } },
  rig: { label: '安定化グリップ', credits: 35, materials: { plate: 1, wire: 2 } },
});
export const LOOT = Object.freeze({
  salvage: { label: '回収品', price: 35 },
  plate: { label: '金属片', price: 12 },
  wire: { label: '配線束', price: 10 },
});

const prototype = () => ({
  credits: 0, stash: { salvage: 0, plate: 0, wire: 0 }, gear: { helmet: 0, rig: 0 },
  returns: 0, losses: 0,
});
const KEYS = [...Object.keys(LOOT)];
const STORE = 'nowhere.expedition.v1';
function num(value) { return Number.isSafeInteger(value) && value >= 0 ? value : 0; }

export function createProgress(storage) {
  let progress = prototype();
  let started = false;
  let settled = false;
  try {
    const data = JSON.parse(storage?.getItem(STORE) ?? 'null');
    if (data) {
      for (const key of ['credits', 'returns', 'losses']) progress[key] = num(data[key]);
      for (const key of KEYS) progress.stash[key] = num(data.stash?.[key]);
      for (const key of Object.keys(GEARS)) progress.gear[key] = num(data.gear?.[key]);
    }
  } catch { /* Empty profile remains usable if storage is unavailable. */ }

  function save() {
    try { storage?.setItem(STORE, JSON.stringify(progress)); } catch { /* Current run is still usable. */ }
  }

  function sell(kind) {
    if (!Object.hasOwn(LOOT, kind) || !progress.stash[kind]) return false;
    progress.stash[kind]--;
    progress.credits += LOOT[kind].price;
    save();
    return true;
  }

  function craft(kind) {
    if (!Object.hasOwn(GEARS, kind)) return false;
    const recipe = GEARS[kind];
    if (progress.credits < recipe.credits ||
        Object.entries(recipe.materials).some(([item, required]) => progress.stash[item] < required)) return false;
    progress.credits -= recipe.credits;
    for (const [item, required] of Object.entries(recipe.materials)) progress.stash[item] -= required;
    progress.gear[kind]++;
    save();
    return true;
  }

  function deploy(chosen) {
    if (started) return null;
    started = true;
    settled = false;
    const loadout = {};
    for (const gear of Object.keys(GEARS)) {
      if (chosen[gear] && progress.gear[gear] > 0) {
        progress.gear[gear]--;
        loadout[gear] = true;
      }
    }
    save();
    return loadout;
  }

  function settle(win, cargo, loadout) {
    if (!started || settled) return false;
    settled = true;
    if (win) {
      progress.returns++;
      for (const key of KEYS) progress.stash[key] += num(cargo[key]);
      for (const key of Object.keys(GEARS)) if (loadout[key]) progress.gear[key]++;
    } else {
      progress.losses++;
    }
    save();
    return true;
  }
  return { progress, deploy, settle, sell, craft };
}
