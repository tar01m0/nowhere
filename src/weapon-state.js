export const CAPACITY = 12;
const ACTION_MS = { reload: 1050, inspect: 1500, cycle: 730 };

export function createWeaponState(reserve = [CAPACITY, CAPACITY]) {
  return { magazine: CAPACITY - 1, chambered: true, reserve, jammed: false, action: null };
}

function chamberFromMagazine(state) {
  state.chambered = state.magazine > 0;
  if (state.chambered) state.magazine--;
}

export function trigger(state, simulateJam = false) {
  if (state.action) return 'busy';
  if (state.jammed) return 'jam';
  if (!state.chambered) return 'empty';
  if (simulateJam) {
    state.jammed = true;
    return 'jam';
  }
  chamberFromMagazine(state);
  return 'shot';
}

export function forceJam(state) {
  if (!state.action && state.chambered && !state.jammed) {
    state.jammed = true;
    return true;
  }
  return false;
}

export function beginAction(state, kind, now, keepMagazine = true) {
  const current = state.action;
  if (current) {
    if (kind !== 'inspect' || current.kind !== kind || current.closing) return false;
    const phase = actionProgress(current, now);
    current.started = now - (1 - phase) * current.duration;
    current.closing = true;
    return true;
  }
  if (kind === 'reload' && (!state.reserve.length || state.magazine === CAPACITY)) return false;
  if (kind === 'cycle' && !state.chambered && state.magazine === 0) return false;
  const duration = ACTION_MS[kind];
  if (duration === undefined) return false;
  state.action = { kind, started: now, duration, keepMagazine };
  return true;
}

export function actionProgress(action, now) {
  if (!action) return 0;
  const limit = action.kind === 'inspect' && !action.closing ? .5 : 1;
  return Math.max(0, Math.min(limit, (now - action.started) / action.duration));
}

export function updateWeapon(state, now) {
  const action = state.action;
  if (!action || actionProgress(action, now) < 1) return;
  state.action = null;
  let ejected = false;
  if (action.kind === 'cycle') {
    ejected = state.chambered;
    state.jammed = false;
    chamberFromMagazine(state);
  } else if (action.kind === 'reload') {
    const previous = state.magazine;
    state.magazine = state.reserve.shift();
    if (previous > 0 && action.keepMagazine) state.reserve.push(previous);
  }
  return { kind: action.kind, ejected };
}
