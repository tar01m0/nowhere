export const RETURN_MS = 2600;
export const ARRIVAL_PHASE = .78;
const ARRIVAL_HOLD_MS = 950;

export function createTransferState() {
  let started;
  return {
    start(now) { started ??= now; },
    progress(now) { return started === undefined ? 0 : Math.min(1, (now - started) / RETURN_MS); },
    finished(now) { return started !== undefined && now - started >= RETURN_MS + ARRIVAL_HOLD_MS; },
  };
}
