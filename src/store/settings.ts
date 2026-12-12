import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";

export type PaginationMode = "load-more" | "infinite";
export type Orientation = "portrait" | "landscape";

interface SettingsState {
  paginationMode: PaginationMode;
  setPaginationMode: (mode: PaginationMode) => void;
  orientation: Orientation | null;
  setOrientation: (orientation: Orientation | null) => void;
  saveFolder: string | null;
  setSaveFolder: (folder: string | null) => Promise<void>;
}

// Rust merges keys into settings.json, so persisting one key at a time is safe.
const persist = async (settings: Record<string, unknown>) => {
  try {
    await invoke("save_settings", { settings });
  } catch (e) {
    console.error("[settings] failed to persist:", e);
  }
};

export const useSettingsStore = create<SettingsState>((set) => ({
  paginationMode: "load-more",
  setPaginationMode: (mode) => {
    set({ paginationMode: mode });
    persist({ paginationMode: mode });
  },
  orientation: null,
  setOrientation: (orientation) => set({ orientation }),
  saveFolder: null,
  setSaveFolder: (folder) => {
    set({ saveFolder: folder });
    return persist({ saveFolder: folder });
  },
}));

export async function loadSettings() {
  try {
    const s = await invoke<Record<string, unknown>>("get_settings");
    const next: Partial<{ saveFolder: string | null; paginationMode: PaginationMode }> = {};
    if (typeof s?.saveFolder === "string") next.saveFolder = s.saveFolder;
    if (s?.paginationMode === "load-more" || s?.paginationMode === "infinite") {
      next.paginationMode = s.paginationMode;
    }
    useSettingsStore.setState(next);
  } catch (e) {
    console.error("[settings] failed to load:", e);
  }
}
