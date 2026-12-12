import { useState, useCallback, useEffect } from "react";
import { getPhotoDetail, type UnsplashPhoto } from "@/api/unsplashClient";
import { getFavorites, saveFavorites } from "@/api/client";

export function useFavorites() {
  const [favorites, setFavorites] = useState<UnsplashPhoto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getFavorites()
      .then((data) => {
        const raw: unknown = JSON.parse(data);
        if (!Array.isArray(raw)) return setFavorites([]);
        if (raw.every((x) => typeof x === "string")) {
          // One-time migration of the legacy ID array to full photo objects,
          // so the panel no longer needs per-photo API calls.
          Promise.all(raw.map((id) => getPhotoDetail(id as string)))
            .then((results) =>
              setFavorites(
                results
                  .filter(
                    (r): r is { data: UnsplashPhoto; error: null } =>
                      r.data !== null && r.error === null,
                  )
                  .map((r) => r.data),
              ),
            )
            .catch(() => setFavorites([]));
        } else {
          setFavorites(raw as UnsplashPhoto[]);
        }
      })
      .catch(() => setFavorites([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (loading) return;
    saveFavorites(JSON.stringify(favorites, null, 2)).catch(() => {});
  }, [favorites, loading]);

  const isFavorite = useCallback(
    (photoId: string) => favorites.some((p) => p.id === photoId),
    [favorites],
  );

  const toggleFavorite = useCallback((photo: UnsplashPhoto) => {
    setFavorites((prev) =>
      prev.some((p) => p.id === photo.id)
        ? prev.filter((p) => p.id !== photo.id)
        : [...prev, photo],
    );
  }, []);

  const removeFavorite = useCallback((photoId: string) => {
    setFavorites((prev) => prev.filter((p) => p.id !== photoId));
  }, []);

  return { favorites, loading, isFavorite, toggleFavorite, removeFavorite };
}
