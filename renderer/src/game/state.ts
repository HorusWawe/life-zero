export interface PlayerState {
  money: number; energy: number; hunger: number; day: number; minutes: number;
  completedJobs: number; activeJob: boolean; jobProgress: number;
}
const STORAGE_KEY = 'life-zero.save.v1';
const DEFAULT_STATE: PlayerState = { money: 120, energy: 72, hunger: 48, day: 1, minutes: 480, completedJobs: 0, activeJob: false, jobProgress: 0 };
function finite(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}
export function loadState(): PlayerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const value = JSON.parse(raw) as Partial<PlayerState>;
    return {
      money: finite(value.money, 120, 0, 1_000_000_000),
      energy: finite(value.energy, 72, 0, 100),
      hunger: finite(value.hunger, 48, 0, 100),
      day: Math.floor(finite(value.day, 1, 1, 99999)),
      minutes: Math.floor(finite(value.minutes, 480, 0, 1439)),
      completedJobs: Math.floor(finite(value.completedJobs, 0, 0, 1_000_000)),
      activeJob: value.activeJob === true,
      jobProgress: Math.floor(finite(value.jobProgress, 0, 0, 3))
    };
  } catch { return { ...DEFAULT_STATE }; }
}
export function saveState(state: PlayerState): void { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
export function advanceTime(state: PlayerState, realSeconds: number): void {
  const total = state.minutes + realSeconds / 3;
  state.day += Math.floor(total / 1440);
  state.minutes = total % 1440;
  state.hunger = Math.max(0, state.hunger - realSeconds * 0.012);
  state.energy = Math.max(0, state.energy - realSeconds * 0.006);
}
export function formatTime(minutes: number): string {
  const hours = Math.floor(minutes / 60), mins = Math.floor(minutes % 60);
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}
