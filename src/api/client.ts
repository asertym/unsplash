import { invoke } from "@tauri-apps/api/core";

// Favorites are stored as a JSON array of photo objects; the JS side owns
// the schema, Rust just persists the string.
export const getFavorites = (): Promise<string> =>
  invoke("get_favorites");

export const saveFavorites = (data: string): Promise<void> =>
  invoke("save_favorites", { data });
