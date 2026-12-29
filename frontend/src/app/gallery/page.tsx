
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Image as ImageIcon,
  Download,
  Trash2,
  Eye,
  X,
  RefreshCw,
  Sparkles,
  Clock3,
  Layers3,
  FolderPlus,
  Plus,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  galleryAPI,
  collectionsAPI,
  getApiErrorMessage,
} from "@/lib/api";

import type { GalleryImage, Collection } from "@/lib/api";

type GalleryItem = GalleryImage & {
  previewUrl: string;
};

const filters = [
  "All",
  "Text to Image",
  "Image to Image",
  "Inpainting",
  "Background Removal",
];

const checkerboardStyle: React.CSSProperties = {
  backgroundColor: "#e5e7eb",
  backgroundImage: `
    linear-gradient(45deg, #b8c0cc 25%, transparent 25%),
    linear-gradient(-45deg, #b8c0cc 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #b8c0cc 75%),
    linear-gradient(-45deg, transparent 75%, #b8c0cc 75%)
  `,
  backgroundSize: "24px 24px",
  backgroundPosition: "0 0, 0 12px, 12px -12px, -12px 0",
};

export default function GalleryPage() {
  const [images, setImages] = useState<GalleryItem[]>([]);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [loading, setLoading] = useState(true);

  const [selectedImage, setSelectedImage] =
    useState<GalleryItem | null>(null);

  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Collection management states
  const [collectionPickerImage, setCollectionPickerImage] =
    useState<GalleryItem | null>(null);

  const [collections, setCollections] = useState<Collection[]>([]);
  const [loadingCollections, setLoadingCollections] = useState(false);
  const [addingToCollection, setAddingToCollection] =
    useState<number | null>(null);

  const loadGallery = useCallback(async () => {
    setLoading(true);

    try {
      const response = await galleryAPI.getImages({
        search: search.trim() || undefined,
        limit: 100,
        offset: 0,
      });

      const records = response.data.images || [];

      const items = await Promise.all(
        records.map(async (image) => {
          try {
            const previewUrl = await galleryAPI.getImageBlob(image.url);
            return { ...image, previewUrl };
          } catch {
            return null;
          }
        })
      );

      setImages(
        items.filter((item): item is GalleryItem => item !== null)
      );
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Unable to load gallery.")
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadGallery();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadGallery]);

  useEffect(() => {
    return () => {
      images.forEach((image) =>
        URL.revokeObjectURL(image.previewUrl)
      );
    };
  }, [images]);

  const filteredImages = images.filter((image) => {
    if (activeFilter === "All") return true;

    const type = image.generation_type?.toLowerCase() || "";

    if (activeFilter === "Text to Image") {
      return type.includes("text") || type.includes("generation");
    }

    if (activeFilter === "Image to Image") {
      return (
        type.includes("image_to_image") ||
        type.includes("image-to-image")
      );
    }

    if (activeFilter === "Inpainting") {
      return type.includes("inpainting");
    }

    if (activeFilter === "Background Removal") {
      return type.includes("background");
    }

    return true;
  });

  // Open collection selection modal and fetch collections.
  const openCollectionPicker = async (image: GalleryItem) => {
    setCollectionPickerImage(image);
    setLoadingCollections(true);
    setCollections([]);

    try {
      const response = await collectionsAPI.getCollections();
      setCollections(response.data.collections || []);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Unable to load collections.")
      );
      setCollectionPickerImage(null);
    } finally {
      setLoadingCollections(false);
    }
  };

  // Add selected image to a collection.
  const handleAddToCollection = async (collection: Collection) => {
    if (!collectionPickerImage) return;

    setAddingToCollection(collection.id);

    try {
      await collectionsAPI.addImage(
        collection.id,
        collectionPickerImage.id
      );

      toast.success(
        `Added to "${collection.name}" successfully.`
      );

      setCollections((previous) =>
        previous.map((item) =>
          item.id === collection.id
            ? {
                ...item,
                image_count: item.image_count + 1,
              }
            : item
        )
      );

      setCollectionPickerImage(null);
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to add image to collection."
        )
      );
    } finally {
      setAddingToCollection(null);
    }
  };

  const handleDelete = async (image: GalleryItem) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this image permanently?"
    );

    if (!confirmed) return;

    setDeletingId(image.id);

    try {
      await galleryAPI.deleteImage(image.id);

      if (selectedImage?.id === image.id) {
        setSelectedImage(null);
      }

      toast.success("Image deleted successfully.");
      await loadGallery();
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Unable to delete image.")
      );
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-10">
      {/* Header */}
      <section className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-cyan-300">
            <Layers3 size={16} />
            YOUR CREATIVE LIBRARY
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Media Gallery
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            All your AI-generated and edited creations, in one place.
          </p>
        </div>

        <button
          onClick={loadGallery}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-slate-900/70 px-4 py-2.5 text-sm text-cyan-200 transition hover:bg-cyan-400/10 disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-panel flex items-center gap-4 p-5">
          <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
            <ImageIcon size={23} />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">
              {images.length}
            </p>
            <p className="text-xs text-slate-400">Saved images</p>
          </div>
        </div>

        <div className="glass-panel flex items-center gap-4 p-5">
          <div className="rounded-xl bg-blue-400/10 p-3 text-blue-300">
            <Sparkles size={23} />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">
              {images.filter((image) => image.generation_type).length}
            </p>
            <p className="text-xs text-slate-400">AI creations</p>
          </div>
        </div>

        <div className="glass-panel flex items-center gap-4 p-5">
          <div className="rounded-xl bg-amber-400/10 p-3 text-amber-300">
            <Clock3 size={23} />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">
              {images.length > 0
                ? formatDate(images[0].created_at)
                : "—"}
            </p>
            <p className="text-xs text-slate-400">Latest creation</p>
          </div>
        </div>
      </section>

      {/* Search and filters */}
      <section className="glass-panel space-y-5 p-5">
        <div className="relative max-w-xl">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search images by prompt..."
            className="w-full rounded-xl border border-white/10 bg-slate-950/70 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
                activeFilter === filter
                  ? "bg-cyan-400 text-slate-950"
                  : "border border-white/10 bg-white/[0.03] text-slate-400 hover:border-cyan-400/30 hover:text-white"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          Showing {filteredImages.length} of {images.length} images
        </p>
      </section>

      {/* Gallery */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="aspect-[4/3] animate-pulse rounded-2xl border border-white/5 bg-slate-800/50"
            />
          ))}
        </div>
      ) : filteredImages.length === 0 ? (
        <div className="glass-panel flex min-h-72 flex-col items-center justify-center px-6 text-center">
          <div className="mb-4 rounded-2xl bg-cyan-400/10 p-5 text-cyan-300">
            <ImageIcon size={34} />
          </div>

          <h2 className="text-lg font-semibold text-white">
            {images.length === 0
              ? "Your gallery is empty"
              : "No matching images"}
          </h2>

          <p className="mt-2 max-w-md text-sm text-slate-400">
            {images.length === 0
              ? "Your generated and edited images will appear here automatically."
              : "Try another search term or select a different filter."}
          </p>

          {images.length === 0 && (
            <a
              href="/generate"
              className="glow-button mt-5 rounded-xl px-5 py-3 text-sm font-semibold"
            >
              <span className="flex items-center gap-2">
                <Sparkles size={16} />
                Create your first image
              </span>
            </a>
          )}
        </div>
      ) : (
        <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
          {filteredImages.map((image) => (
            <article
              key={image.id}
              className="glass-panel group mb-5 break-inside-avoid overflow-hidden"
            >
              {/* Checkerboard transparency preview */}
              <div
                className="relative overflow-hidden"
                style={checkerboardStyle}
              >
                <img
                  src={image.previewUrl}
                  alt={image.prompt || "AI generated image"}
                  loading="lazy"
                  className="block h-auto max-h-[520px] w-full object-contain transition duration-500 group-hover:scale-[1.02]"
                />

                <div className="absolute inset-0 flex items-center justify-center gap-3 bg-slate-950/65 opacity-0 transition group-hover:opacity-100">
                  <button
                    onClick={() => setSelectedImage(image)}
                    title="View details"
                    className="rounded-xl bg-white/15 p-3 text-white backdrop-blur hover:bg-cyan-400 hover:text-slate-950"
                  >
                    <Eye size={19} />
                  </button>

                  <a
                    href={image.previewUrl}
                    download={image.filename}
                    title="Download original"
                    className="rounded-xl bg-white/15 p-3 text-white backdrop-blur hover:bg-cyan-400 hover:text-slate-950"
                  >
                    <Download size={19} />
                  </a>

                  <button
                    onClick={() => openCollectionPicker(image)}
                    title="Add to Collection"
                    className="rounded-xl bg-white/15 p-3 text-white backdrop-blur hover:bg-cyan-400 hover:text-slate-950"
                  >
                    <FolderPlus size={19} />
                  </button>

                  <button
                    onClick={() => handleDelete(image)}
                    disabled={deletingId === image.id}
                    title="Delete image"
                    className="rounded-xl bg-white/15 p-3 text-white backdrop-blur hover:bg-red-500 disabled:opacity-50"
                  >
                    <Trash2 size={19} />
                  </button>
                </div>
              </div>

              <div className="space-y-3 p-4">
                <p className="line-clamp-2 text-sm text-slate-200">
                  {image.prompt || "No prompt available"}
                </p>

                <div className="flex items-center justify-between gap-3 text-[11px] text-slate-500">
                  <span className="rounded-md border border-cyan-400/15 bg-cyan-400/5 px-2 py-1 text-cyan-300">
                    {image.generation_type || "AI Image"}
                  </span>

                  <span>{formatDate(image.created_at)}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Image details modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="glass-panel max-h-[90vh] w-full max-w-4xl overflow-y-auto p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                Image Details
              </h2>

              <button
                onClick={() => setSelectedImage(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div
                className="flex items-center justify-center overflow-hidden rounded-xl"
                style={checkerboardStyle}
              >
                <img
                  src={selectedImage.previewUrl}
                  alt={selectedImage.prompt}
                  className="max-h-[65vh] w-full object-contain"
                />
              </div>

              <div className="space-y-5">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                    Prompt
                  </p>
                  <p className="text-sm leading-6 text-slate-200">
                    {selectedImage.prompt || "No prompt available"}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    ["Style", selectedImage.style || "Not specified"],
                    ["Provider", selectedImage.provider || "Not specified"],
                    [
                      "Dimensions",
                      `${selectedImage.width} × ${selectedImage.height}`,
                    ],
                    [
                      "Aspect ratio",
                      selectedImage.aspect_ratio || "Not specified",
                    ],
                    ["Seed", selectedImage.seed ?? "Not available"],
                    ["Type", selectedImage.generation_type || "AI Image"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-white/10 bg-slate-950/40 p-3"
                    >
                      <p className="text-[11px] text-slate-500">
                        {label}
                      </p>
                      <p className="mt-1 break-words text-sm text-white">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-slate-500">
                  Created on {formatDate(selectedImage.created_at)}
                </p>

                <a
                  href={selectedImage.previewUrl}
                  download={selectedImage.filename}
                  className="glow-button flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
                >
                  <Download size={17} />
                  Download Original Image
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add to Collection modal */}
      {collectionPickerImage && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => {
            if (addingToCollection === null) {
              setCollectionPickerImage(null);
            }
          }}
        >
          <div
            className="glass-panel w-full max-w-md p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Add to Collection
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Choose where to save this image.
                </p>
              </div>

              <button
                onClick={() => setCollectionPickerImage(null)}
                disabled={addingToCollection !== null}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            {loadingCollections ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Loading collections...
              </div>
            ) : collections.length === 0 ? (
              <div className="py-8 text-center">
                <Layers3
                  size={32}
                  className="mx-auto mb-3 text-cyan-300"
                />

                <p className="font-medium text-white">
                  No collections available
                </p>

                <p className="mt-2 text-sm text-slate-400">
                  Create a collection before adding images.
                </p>

                <a
                  href="/collections"
                  className="glow-button mt-5 inline-flex rounded-xl px-5 py-3 text-sm font-semibold"
                >
                  Create Collection
                </a>
              </div>
            ) : (
              <div className="max-h-80 space-y-2 overflow-y-auto">
                {collections.map((collection) => (
                  <button
                    key={collection.id}
                    onClick={() => handleAddToCollection(collection)}
                    disabled={addingToCollection !== null}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-slate-950/50 p-4 text-left transition hover:border-cyan-400/40 hover:bg-cyan-400/5 disabled:opacity-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-cyan-400/10 p-2 text-cyan-300">
                        <FolderPlus size={19} />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-white">
                          {collection.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {collection.image_count} images
                        </p>
                      </div>
                    </div>

                    {addingToCollection === collection.id ? (
                      <RefreshCw
                        size={17}
                        className="animate-spin text-cyan-300"
                      />
                    ) : (
                      <Plus
                        size={18}
                        className="text-cyan-300"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
