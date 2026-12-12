import { useState, useCallback, useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import { SearchBar } from "@/components/SearchBar";
import { MasonryGrid } from "@/components/MasonryGrid";
import { FilterBar } from "@/components/FilterBar";
import { Lightbox } from "@/components/Lightbox";
import { FavoritesPanel } from "@/components/FavoritesPanel";
import { SettingsPanel } from "@/components/SettingsPanel";
import { Button } from "@/components/ui/button";
import { Heart, Image, Sun, Moon } from "@phosphor-icons/react";
import { useUnsplash } from "@/hooks/useUnsplash";
import { useFavorites } from "@/hooks/useFavorites";
import type { UnsplashPhoto } from "@/api/unsplashClient";
import { useSettingsStore, loadSettings, type Orientation } from "@/store/settings";

import { invoke } from "@tauri-apps/api/core";

function App() {
	const { paginationMode, orientation, setOrientation, saveFolder } =
		useSettingsStore();
	const { theme, setTheme } = useTheme();
	const { photos, loading, error, hasMore, query, search, loadMore } =
		useUnsplash();
	const { favorites, loading: favLoading, isFavorite, toggleFavorite, removeFavorite } =
		useFavorites();
	const [lightboxPhoto, setLightboxPhoto] = useState<UnsplashPhoto | null>(null);
	const [favoritesOpen, setFavoritesOpen] = useState(false);
	const [activeModifier, setActiveModifier] = useState<string | null>(null);
	// -1 means the lightbox was opened from a source outside the grid
	// (favorites), where prev/next don't apply.
	const [lightboxIndex, setLightboxIndex] = useState(-1);

	const handleSearch = useCallback(
		(query: string) => {
			setActiveModifier(null);
			search(query, true);
		},
		[search],
	);

	const buildQuery = (slug: string | null) =>
		[query, slug].filter(Boolean).join(" ");

	const handleSelectModifier = useCallback(
		(slug: string | null) => {
			setActiveModifier(slug === activeModifier ? null : slug);
			search(buildQuery(slug), true);
		},
		[activeModifier, search, query],
	);

	const handleOrientationChange = useCallback(
		(o: Orientation | null) => {
			setOrientation(o);
			search(buildQuery(activeModifier), true);
		},
		[setOrientation, activeModifier, search, query],
	);

	const handleLoadMore = useCallback(() => {
		loadMore();
	}, [loadMore]);

	const handleOpenLightbox = useCallback(
		(photo: UnsplashPhoto) => {
			setLightboxPhoto(photo);
			setLightboxIndex(photos.findIndex((p) => p.id === photo.id));
		},
		[photos],
	);

	const handleLightboxPrev = useCallback(() => {
		if (lightboxIndex <= 0) return;
		setLightboxPhoto(photos[lightboxIndex - 1]);
		setLightboxIndex(lightboxIndex - 1);
	}, [photos, lightboxIndex]);

	const handleLightboxNext = useCallback(() => {
		if (lightboxIndex < 0 || lightboxIndex >= photos.length - 1) return;
		setLightboxPhoto(photos[lightboxIndex + 1]);
		setLightboxIndex(lightboxIndex + 1);
	}, [photos, lightboxIndex]);

	const handleCloseLightbox = useCallback(() => {
		setLightboxPhoto(null);
		setLightboxIndex(-1);
	}, []);

	const handleToggleFavorite = useCallback(
		(photo: UnsplashPhoto) => {
			toggleFavorite(photo);
			const wasFav = isFavorite(photo.id);
			toast(wasFav ? "Removed from favorites" : "Added to favorites", {
				description: wasFav
					? "Photo removed from your collection"
					: "Photo saved to your collection",
			});
		},
		[isFavorite, toggleFavorite],
	);



	const handleSave = useCallback(async () => {
		if (!lightboxPhoto) return;
		try {
			const path = await invoke<string>("save_photo", {
				url: lightboxPhoto.urls.raw,
				filename: `${lightboxPhoto.slug}.jpg`,
				destDir: saveFolder,
			});
			toast("Saved", { description: path });
		} catch (e) {
			toast.error("Save failed", {
				description: e instanceof Error ? e.message : String(e),
			});
		}
	}, [lightboxPhoto, saveFolder]);

	useEffect(() => {
		if (error) {
			toast.error("Error", { description: error });
		}
	}, [error]);

	// Initial load on mount
	useEffect(() => {
		search("", true);
		loadSettings();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Update window title with current search query
	useEffect(() => {
		document.title = query ? `${query} · Unsplash Wallpapers` : "Unsplash Wallpapers";
	}, [query]);

	return (
		<div className="bg-background min-h-screen">
			<header className="top-0 z-40 sticky bg-background/80 backdrop-blur-xl border-border/60 border-b">
				<div className="flex items-center gap-4 px-4 py-3">
					<div className="flex items-center gap-2 shrink-0">
						<div className="flex justify-center items-center bg-linear-to-br from-purple-500 to-pink-500 rounded-lg size-8">
							<Image className="size-4 text-white" weight="fill" />
						</div>
						<span className="hidden sm:block font-bold text-lg">Unsplash</span>
					</div>

					<SearchBar onSearch={handleSearch} />

					<div className="flex items-center gap-2 ml-auto">
						<Button
							variant="ghost"
							size="icon"
							onClick={() => setFavoritesOpen(true)}
							className="relative">
							<Heart className="size-4" weight="light" />
							{favorites.length > 0 && (
								<span className="-top-0.5 -right-0.5 absolute flex justify-center items-center bg-red-500 rounded-full size-4 font-bold text-[10px] text-white">
									{favorites.length}
								</span>
							)}
						</Button>
						<Button
							variant="ghost"
							size="icon"
							onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
							className="size-9">
							<Sun className="hidden dark:block size-4" weight="light" />
							<Moon className="dark:hidden block size-4" weight="light" />
						</Button>
						<SettingsPanel />
					</div>
				</div>
			</header>

			<main className="px-4 py-6">
				<FilterBar
					activeModifier={activeModifier}
					onSelectModifier={handleSelectModifier}
					orientation={orientation}
					onOrientationChange={handleOrientationChange}
				/>

				{photos.length === 0 && !loading && (
					<div className="flex flex-col justify-center items-center py-32 text-center">
						<div className="flex justify-center items-center bg-muted/50 mb-4 rounded-2xl size-20">
							<Image
								className="size-10 text-muted-foreground/60"
								weight="light"
							/>
						</div>
						<h2 className="mb-2 font-semibold text-xl">Explore Wallpapers</h2>
						<p className="mb-6 max-w-md text-muted-foreground">
							Search for your favorite wallpapers or tap a modifier below to get
							started.
						</p>
						<p className="text-muted-foreground/60 text-xs">
							Modifiers: Nature · Technology · Travel · Minimal · Space
						</p>
					</div>
				)}

				<MasonryGrid
					photos={photos}
					isFavorite={isFavorite}
					onToggleFavorite={handleToggleFavorite}
					onOpenLightbox={handleOpenLightbox}
					loading={loading}
					hasMore={hasMore}
					onLoadMore={handleLoadMore}
					paginationMode={paginationMode}
				/>
			</main>

			<Lightbox
				photo={lightboxPhoto}
				isFavorite={lightboxPhoto ? isFavorite(lightboxPhoto.id) : false}
				onClose={handleCloseLightbox}
				onToggleFavorite={handleToggleFavorite}
				onSave={handleSave}
				onPrev={lightboxIndex > 0 ? handleLightboxPrev : undefined}
				onNext={
					lightboxIndex >= 0 && lightboxIndex < photos.length - 1
						? handleLightboxNext
						: undefined
				}
			/>

			<FavoritesPanel
				open={favoritesOpen}
				onOpenChange={setFavoritesOpen}
				photos={favorites}
				loading={favLoading}
				onOpenLightbox={handleOpenLightbox}
				onRemove={removeFavorite}
			/>

			<Toaster />
		</div>
	);
}

export default App;
