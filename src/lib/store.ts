import { initialState } from "./demo-data";
import type { State } from "./types";

/** Kleiner Speicher, damit Antworten des Modells immer auf den aktuellen Stand treffen. */
export function createStore() {
  let state = initialState();
  const listeners = new Set<() => void>();
  const set = (next: State) => {
    state = next;
    listeners.forEach((l) => l());
  };
  return {
    get: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    update: (change: (s: State) => State, notice?: string) => {
      const next = change(state);
      set(
        notice
          ? { ...next, counter: next.counter + 1, notice: { id: next.counter + 1, text: notice } }
          : next,
      );
    },
    reset: () => set(initialState(state.epoch + 1)),
  };
}

export type Update = ReturnType<typeof createStore>["update"];
