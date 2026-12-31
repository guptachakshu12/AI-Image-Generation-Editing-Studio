
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  History,
  Search,
  RefreshCw,
  Image as ImageIcon,
  Copy,
  ExternalLink,
  Sparkles,
  Clock3,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  X,
  ChevronLeft,
  ChevronRight,
  WandSparkles,
  Layers3,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  historyAPI,
  galleryAPI,
  getApiErrorMessage,
} from "@/lib/api";
import { copyTextToClipboard } from "@/lib/copy";

import type { GenerationHistoryItem } from "@/lib/api";

const PAGE_SIZE = 20;

export default function HistoryPage() {
  const [historyItems, setHistoryItems] = useState<GenerationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [selectedItem, setSelectedItem] =
    useState<GenerationHistoryItem | null>(null);

  const [imageUrls, setImageUrls] = useState<Record<number, string>>({});
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});
  const [loadingImages, setLoadingImages] = useState(false);

  const loadHistory = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const response = await historyAPI.getHistory({
        limit: PAGE_SIZE,
        offset,
      });

      setHistoryItems(response.data.history || []);
      setTotal(response.data.total || 0);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Unable to load generation history.")
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [offset]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Load protected image files and create browser preview URLs.
  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    async function loadPreviews() {
      const allImages = historyItems.flatMap(
        (item) => item.images || []
      );

      const results = await Promise.all(
        allImages.map(async (image) => {
          try {
            const url = await galleryAPI.getImageBlob(image.url);
            createdUrls.push(url);

            return {
              id: image.id,
              url,
            };
          } catch (error) {
            console.error(
              "Unable to load history image:",
              image.id,
              image.url,
              error
            );

            return {
              id: image.id,
              url: null,
            };
          }
        })
      );

      if (cancelled) {
        createdUrls.forEach((url) => URL.revokeObjectURL(url));
        return;
      }

      const urls: Record<number, string> = {};
      const errors: Record<number, boolean> = {};

      results.forEach((result) => {
        if (result.url) {
          urls[result.id] = result.url;
        } else {
          errors[result.id] = true;
        }
      });

      setImageUrls(urls);
      setImageErrors(errors);
    }

    if (historyItems.length > 0) {
      loadPreviews();
    } else {
      setImageUrls({});
      setImageErrors({});
    }

    return () => {
      cancelled = true;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [historyItems]);

  const filteredHistory = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return historyItems;

    return historyItems.filter((item) =>
      [
        item.prompt,
        item.negative_prompt,
        item.style,
        item.model,
        item.provider,
        item.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [historyItems, search]);

  const openDetails = async (item: GenerationHistoryItem) => {
    setSelectedItem(item);
    setLoadingImages(true);

    try {
      const response = await historyAPI.getDetails(item.id);
      setSelectedItem(response.data.history);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Unable to load generation details.")
      );
    } finally {
      setLoadingImages(false);
    }
  };

  const copyPrompt = async (prompt: string) => {
    const copied = await copyTextToClipboard(prompt);

    if (copied) {
      toast.success("Prompt copied.");
    } else {
      toast.error("Unable to copy prompt.");
    }
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });

  const getStatusIcon = (status: string) => {
    const normalized = status.toLowerCase();

    if (normalized === "completed") {
      return <CheckCircle2 size={15} className="text-emerald-400" />;
    }

    if (normalized === "failed") {
      return <XCircle size={15} className="text-red-400" />;
    }

    return (
      <LoaderCircle
        size={15}
        className="animate-spin text-amber-400"
      />
    );
  };

  const getStatusColor = (status: string) => {
    const normalized = status.toLowerCase();

    if (normalized === "completed") {
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
    }

    if (normalized === "failed") {
      return "border-red-400/20 bg-red-400/10 text-red-300";
    }

    return "border-amber-400/20 bg-amber-400/10 text-amber-300";
  };

  const completedCount = historyItems.filter(
    (item) => item.status.toLowerCase() === "completed"
  ).length;

  const failedCount = historyItems.filter(
    (item) => item.status.toLowerCase() === "failed"
  ).length;

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-12">
      {/* Header */}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm text-cyan-300">
            <History size={17} />
            <span className="font-medium tracking-wide">
              GENERATION ACTIVITY
            </span>
          </div>

          <h1 className="text-3xl font-bold text-white sm:text-4xl">
            Generation <span className="gold-text">History</span>
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            Explore your previous AI creations and revisit the prompts and
            settings used to generate them.
          </p>
        </div>

        <button
          onClick={() => loadHistory(true)}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/20 bg-slate-900/60 px-4 py-3 text-sm text-cyan-200 transition hover:border-cyan-300/50 hover:bg-cyan-400/10 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh history
        </button>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Total records</span>
            <History size={19} className="text-cyan-300" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">{total}</p>
          <p className="mt-1 text-xs text-slate-500">Saved generations</p>
        </div>

        <div className="glass-panel p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Completed on page</span>
            <CheckCircle2 size={19} className="text-emerald-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-emerald-300">
            {completedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Successful generations
          </p>
        </div>

        <div className="glass-panel p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Failed on page</span>
            <XCircle size={19} className="text-red-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-red-300">
            {failedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Unsuccessful generations
          </p>
        </div>
      </section>

      {/* Search */}
      <section className="glass-panel flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-lg">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search prompts, styles, models..."
            className="w-full rounded-xl border border-white/10 bg-slate-950/60 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
          />
        </div>

        <div className="text-sm text-slate-400">
          Showing{" "}
          <span className="font-semibold text-white">
            {filteredHistory.length}
          </span>{" "}
          of {historyItems.length} records on this page
        </div>
      </section>

      {/* History records */}
      {loading ? (
        <div className="glass-panel flex min-h-64 flex-col items-center justify-center gap-3">
          <LoaderCircle
            size={30}
            className="animate-spin text-cyan-300"
          />
          <p className="text-sm text-slate-400">
            Loading your history...
          </p>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="glass-panel flex min-h-80 flex-col items-center justify-center px-6 text-center">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10">
            {search ? (
              <Search size={28} className="text-cyan-300" />
            ) : (
              <History size={28} className="text-cyan-300" />
            )}
          </div>

          <h2 className="text-xl font-semibold text-white">
            {search ? "No matching generations" : "Your history is empty"}
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
            {search
              ? "Try another search term."
              : "Your generated images and their settings will appear here."}
          </p>

          {!search && (
            <Link
              href="/generate"
              className="glow-button mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
            >
              <Sparkles size={17} />
              Create your first image
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredHistory.map((item) => (
            <article
              key={item.id}
              className="glass-panel overflow-hidden transition hover:border-cyan-300/30"
            >
              <div className="grid gap-5 p-4 sm:grid-cols-[180px_1fr] sm:p-5">
                {/* Actual generated image previews */}
                <div className="grid min-h-36 grid-cols-2 gap-1 overflow-hidden rounded-xl border border-white/10 bg-slate-950/70">
                  {item.images.length > 0 ? (
                    item.images.slice(0, 4).map((image) => (
                      <div
                        key={image.id}
                        className={`flex h-36 items-center justify-center overflow-hidden bg-slate-900 ${
                          item.images.length === 1 ? "col-span-2" : ""
                        }`}
                      >
                        {imageUrls[image.id] ? (
                          <img
                            src={imageUrls[image.id]}
                            alt={item.prompt}
                            loading="lazy"
                            className="h-full w-full object-contain object-center"
                          />
                        ) : imageErrors[image.id] ? (
                          <div className="flex flex-col items-center gap-1 text-slate-500">
                            <ImageIcon size={22} />
                            <span className="text-[10px]">
                              Unavailable
                            </span>
                          </div>
                        ) : (
                          <LoaderCircle
                            size={22}
                            className="animate-spin text-cyan-300"
                          />
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="col-span-2 flex flex-col items-center justify-center gap-2 text-slate-500">
                      <ImageIcon size={28} />
                      <span className="text-xs">
                        No image generated
                      </span>
                    </div>
                  )}
                </div>

                {/* Generation details */}
                <div className="min-w-0">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusColor(item.status)}`}
                    >
                      {getStatusIcon(item.status)}
                      {item.status}
                    </span>

                    <span className="rounded-full border border-cyan-300/15 bg-cyan-300/5 px-2.5 py-1 text-xs text-cyan-200">
                      {item.generation_type || "Text to Image"}
                    </span>

                    <span className="text-xs text-slate-500">
                      <Clock3 size={12} className="mr-1 inline" />
                      {formatDate(item.created_at)}
                    </span>
                  </div>

                  <p className="line-clamp-3 text-sm leading-6 text-slate-200">
                    {item.prompt}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {item.style && (
                      <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300">
                        <WandSparkles
                          size={12}
                          className="mr-1 inline"
                        />
                        {item.style}
                      </span>
                    )}

                    {item.aspect_ratio && (
                      <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300">
                        {item.aspect_ratio}
                      </span>
                    )}

                    {item.quality && (
                      <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300">
                        {item.quality}
                      </span>
                    )}

                    <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300">
                      <Layers3
                        size={12}
                        className="mr-1 inline"
                      />
                      Batch: {item.batch_size}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/5 pt-4">
                    <button
                      onClick={() => openDetails(item)}
                      className="glow-button inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold"
                    >
                      View details
                      <ExternalLink size={14} />
                    </button>

                    <button
                      onClick={() => copyPrompt(item.prompt)}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-slate-300 transition hover:bg-white/10"
                    >
                      <Copy size={14} />
                      Copy prompt
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3">
            <p className="text-sm text-slate-400">
              Page {currentPage} of {totalPages}
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                disabled={offset === 0}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/60 px-4 py-2.5 text-sm text-slate-300 transition hover:border-cyan-300/30 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                onClick={() => setOffset(offset + PAGE_SIZE)}
                disabled={offset + PAGE_SIZE >= total}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/60 px-4 py-2.5 text-sm text-slate-300 transition hover:border-cyan-300/30 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="my-auto max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-cyan-300/20 bg-[#0b1727] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#0b1727]/95 px-5 py-4 backdrop-blur">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Generation details
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Record #{selectedItem.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedItem(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Prompt
                </label>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-200">
                  {selectedItem.prompt}
                </p>
              </div>

              {selectedItem.negative_prompt && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Negative prompt
                  </label>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {selectedItem.negative_prompt}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  ["Style", selectedItem.style],
                  ["Aspect ratio", selectedItem.aspect_ratio],
                  ["Quality", selectedItem.quality],
                  ["Provider", selectedItem.provider],
                  ["Model", selectedItem.model],
                  ["Seed", selectedItem.seed],
                  ["Batch size", selectedItem.batch_size],
                  ["Status", selectedItem.status],
                  ["Type", selectedItem.generation_type],
                ].map(([label, value]) => (
                  <div
                    key={String(label)}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
                  >
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-1 break-words text-sm font-medium text-slate-200">
                      {value === null || value === undefined || value === ""
                        ? "Not available"
                        : String(value)}
                    </p>
                  </div>
                ))}
              </div>

              {selectedItem.error_message && (
                <div className="rounded-xl border border-red-400/20 bg-red-400/5 p-4">
                  <p className="text-xs font-semibold text-red-300">
                    Error information
                  </p>
                  <p className="mt-2 text-sm text-red-200">
                    {selectedItem.error_message}
                  </p>
                </div>
              )}

              {/* Generated images */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Generated images
                  </h3>
                  <span className="text-xs text-slate-500">
                    {selectedItem.images.length} files
                  </span>
                </div>

                {loadingImages ? (
                  <div className="flex min-h-32 items-center justify-center">
                    <LoaderCircle
                      size={24}
                      className="animate-spin text-cyan-300"
                    />
                  </div>
                ) : selectedItem.images.length === 0 ? (
                  <p className="rounded-xl border border-white/10 bg-white/[0.03] p-5 text-center text-sm text-slate-400">
                    No generated images available.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {selectedItem.images.map((image) => (
                      <div
                        key={image.id}
                        className="overflow-hidden rounded-xl border border-white/10 bg-slate-950/60"
                      >
                        {imageUrls[image.id] ? (
                          <img
                            src={imageUrls[image.id]}
                            alt={selectedItem.prompt}
                            className="max-h-72 w-full object-contain object-center"
                          />
                        ) : (
                          <div className="flex h-40 items-center justify-center text-xs text-slate-500">
                            {imageErrors[image.id]
                              ? "Preview unavailable"
                              : "Loading preview..."}
                          </div>
                        )}

                        <div className="p-3 text-xs text-slate-400">
                          {image.width && image.height
                            ? `${image.width} × ${image.height}`
                            : image.filename}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-white/10 pt-4">
                <button
                  onClick={() => copyPrompt(selectedItem.prompt)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/10"
                >
                  <Copy size={15} />
                  Copy prompt
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
