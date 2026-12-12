import { useState, useCallback, useRef } from "react";
import { searchPhotos, type UnsplashPhoto } from "@/api/unsplashClient";
import { useSettingsStore } from "@/store/settings";

const PER_PAGE = 20;

export function useUnsplash() {
  const [photos, setPhotos] = useState<UnsplashPhoto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [query, setQuery] = useState("");

  // Page is a ref, not state: it only drives requests, never renders.
  const pageRef = useRef(1);
  const abortRef = useRef<AbortController | null>(null);

  const search = useCallback(async (q: string, reset: boolean) => {
    // Cancel the in-flight request so a stale response can't clobber newer state.
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (reset) {
      setPhotos([]);
      pageRef.current = 1;
      setHasMore(true);
    }
    const fullQuery = q.trim() ? `wallpapers ${q.trim()}` : "wallpapers";
    setQuery(q.trim());
    setLoading(true);
    setError(null);

    try {
      // Read at call time: setOrientation + immediate search() in the same
      // event would otherwise fire with the stale render-time value.
      const orientation = useSettingsStore.getState().orientation ?? undefined;
      const result = await searchPhotos(
        fullQuery,
        pageRef.current,
        PER_PAGE,
        orientation,
        controller.signal,
      );

      if (result.error) {
        throw new Error(
          typeof result.error === "string" ? result.error : JSON.stringify(result.error),
        );
      }

      const data = result.data!;
      setPhotos((prev) => (reset ? data.results : [...prev, ...data.results]));
      setHasMore(pageRef.current < data.total_pages);
      pageRef.current++;
    } catch (e) {
      if (!controller.signal.aborted) {
        setError(e instanceof Error ? e.message : "Failed to search photos");
      }
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  }, []);

  const loadMore = useCallback(() => {
    if (loading || !hasMore) return;
    search(query, false);
  }, [query, loading, hasMore, search]);

  return { photos, loading, error, hasMore, query, search, loadMore };
}
