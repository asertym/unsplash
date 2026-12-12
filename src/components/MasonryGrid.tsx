import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PhotoCard } from "./PhotoCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { UnsplashPhoto } from "@/api/unsplashClient";
import { type PaginationMode } from "@/store/settings";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";

interface MasonryGridProps {
  photos: UnsplashPhoto[];
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (photo: UnsplashPhoto) => void;
  onOpenLightbox: (photo: UnsplashPhoto) => void;
  loading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  paginationMode: PaginationMode;
}

const SKELETON_HEIGHTS = [260, 180, 320, 220];

// Keep cards ~400px+ wide; add columns as the window gets wider (up to 8 at 3440px)
const MIN_COL_W = 500;
const GAP = 16;
function columnCount(width: number): number {
  return Math.min(
    8,
    Math.max(1, Math.floor((width + GAP) / (MIN_COL_W + GAP)))
  );
}

interface GridItem {
  photo: UnsplashPhoto | null; // null = skeleton
  skeletonIndex: number;
}

export function MasonryGrid({
  photos,
  isFavorite,
  onToggleFavorite,
  onOpenLightbox,
  loading,
  hasMore,
  onLoadMore,
  paginationMode,
}: MasonryGridProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const cols = width > 0 ? columnCount(width) : 1;

  const sentinelRef = useInfiniteScroll(
    useCallback(() => {
      if (paginationMode === "infinite" && hasMore && !loading) {
        onLoadMore();
      }
    }, [paginationMode, hasMore, loading, onLoadMore]),
    paginationMode === "infinite"
  );

  // Greedy shortest-column placement using pixel-accurate height estimates.
  // Prefix-stable: appending photos never moves already-placed ones.
  const columns = useMemo(() => {
    const items: GridItem[] = photos.map((photo) => ({
      photo,
      skeletonIndex: -1,
    }));
    if (loading) {
      const count = photos.length === 0 ? 8 : 4;
      for (let i = 0; i < count; i++) {
        items.push({ photo: null, skeletonIndex: i });
      }
    }

    // gap-4 between columns/items = 16px; cards are image-only now
    const colW = width > 0 ? (width - (cols - 1) * GAP) / cols : 0;
    const estHeight = (item: GridItem) =>
      item.photo
        ? colW / (item.photo.width / item.photo.height) + GAP
        : SKELETON_HEIGHTS[item.skeletonIndex % SKELETON_HEIGHTS.length] + GAP;

    const result: GridItem[][] = Array.from({ length: cols }, () => []);
    const heights = new Array<number>(cols).fill(0);
    for (const item of items) {
      let i = 0;
      for (let c = 1; c < cols; c++) if (heights[c] < heights[i]) i = c;
      result[i].push(item);
      heights[i] += estHeight(item);
    }
    return result;
  }, [photos, loading, cols, width]);

  return (
    <>
      <div ref={containerRef} className="flex items-start gap-4">
        {columns.map((col, i) => (
          <div key={i} className="flex min-w-0 flex-1 flex-col gap-4">
            {col.map((item) =>
              item.photo ? (
                <PhotoCard
                  key={item.photo.id}
                  photo={item.photo}
                  isFavorite={isFavorite(item.photo.id)}
                  onToggleFavorite={onToggleFavorite}
                  onOpenLightbox={onOpenLightbox}
                />
              ) : (
                <Skeleton
                  key={`skeleton-${i}-${item.skeletonIndex}`}
                  className="w-full rounded-xl"
                  style={{
                    height: `${SKELETON_HEIGHTS[item.skeletonIndex % SKELETON_HEIGHTS.length]}px`,
                  }}
                />
              )
            )}
          </div>
        ))}
      </div>
      <div ref={sentinelRef} className="h-px" />
      {paginationMode === "load-more" && hasMore && (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" onClick={onLoadMore} disabled={loading}>
            {loading ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </>
  );
}
