
"use client";

import { useEffect, useRef, useState } from "react";
import {
  Upload,
  ImagePlus,
  WandSparkles,
  Download,
  X,
  LoaderCircle,
  Sparkles,
  CheckCircle2,
  Scissors,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  backgroundRemovalAPI,
  galleryAPI,
  getAuthToken,
  getAuthUserId,
  getApiErrorMessage,
} from "@/lib/api";

import {
  saveToolDraft,
  loadToolDraft,
} from "@/lib/tool-drafts";

interface ProcessedImage {
  id: number;
  filename: string;
  url: string;
  width: number;
  height: number;
  generation_type: string;
}

interface SavedBackgroundState {
  result: ProcessedImage | null;
}

const DRAFT_KEY = "background-removal";

export default function BackgroundRemovalPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [originalPreview, setOriginalPreview] = useState("");
  const [resultPreview, setResultPreview] = useState("");
  const [result, setResult] = useState<ProcessedImage | null>(null);
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Restore only the currently authenticated user's workspace.
  useEffect(() => {
    let cancelled = false;

    async function restoreWorkspace() {
      const currentUserId = getAuthUserId();

      if (!currentUserId) {
        setRestoring(false);
        return;
      }

      setUserId(currentUserId);

      try {
        const draft = await loadToolDraft(
          currentUserId,
          DRAFT_KEY
        );

        if (!draft || cancelled) return;

        const saved = draft.data as unknown as SavedBackgroundState;

        if (draft.file?.blob) {
          const restoredFile = new File(
            [draft.file.blob],
            draft.file.name,
            {
              type: draft.file.type,
              lastModified: draft.file.lastModified,
            }
          );

          if (!cancelled) {
            setFile(restoredFile);
            setOriginalPreview(
              URL.createObjectURL(restoredFile)
            );
          }
        }

        if (saved.result?.url) {
          try {
            const blobUrl = await galleryAPI.getImageBlob(
              saved.result.url
            );

            if (cancelled) {
              URL.revokeObjectURL(blobUrl);
              return;
            }

            setResult(saved.result);
            setResultPreview(blobUrl);
          } catch (error) {
            console.error(
              "Could not restore background removal result:",
              error
            );
            toast.error(
              "Could not restore the previous result."
            );
          }
        }
      } catch (error) {
        console.error(
          "Could not restore background removal workspace:",
          error
        );
        toast.error(
          "Unable to restore your saved workspace."
        );
      } finally {
        if (!cancelled) {
          setRestoring(false);
        }
      }
    }

    restoreWorkspace();

    return () => {
      cancelled = true;
    };
  }, []);

  // Automatically save the workspace under the current user's ID.
  useEffect(() => {
    if (restoring || !userId) return;

    const savedState: SavedBackgroundState = {
      result,
    };

    saveToolDraft(
      userId,
      DRAFT_KEY,
      savedState as unknown as Record<string, unknown>,
      file
    ).catch((error) => {
      console.error(
        "Could not save background removal workspace:",
        error
      );
    });
  }, [file, result, restoring, userId]);

  // Release temporary preview URLs when they are replaced or the page closes.
  useEffect(() => {
    return () => {
      if (originalPreview) {
        URL.revokeObjectURL(originalPreview);
      }

      if (resultPreview) {
        URL.revokeObjectURL(resultPreview);
      }
    };
  }, [originalPreview, resultPreview]);

  const handleFileChange = (selectedFile?: File) => {
    if (!selectedFile) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      toast.error("Please upload a JPG, PNG or WebP image.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error("Image size must be 10 MB or less.");
      return;
    }

    setFile(selectedFile);
    setOriginalPreview(URL.createObjectURL(selectedFile));
    setResultPreview("");
    setResult(null);
  };

  const handleRemoveBackground = async () => {
    if (!file) {
      toast.error("Please upload an image first.");
      return;
    }

    if (!getAuthToken()) {
      toast.error("Please log in to use background removal.");
      return;
    }

    setLoading(true);

    try {
      const response = await backgroundRemovalAPI.removeBackground(file);
      const image = response.data.image as ProcessedImage;

      const imageBlobUrl = await galleryAPI.getImageBlob(image.url);

      setResult(image);
      setResultPreview(imageBlobUrl);

      toast.success("Background removed successfully!");
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(
          error,
          "Background removal failed. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!resultPreview) return;

    const link = document.createElement("a");
    link.href = resultPreview;
    link.download = `background-removed-${result?.id ?? "image"}.png`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const clearImage = () => {
    setFile(null);
    setOriginalPreview("");
    setResultPreview("");
    setResult(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (restoring) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center gap-4">
        <LoaderCircle
          size={35}
          className="animate-spin text-cyan-300"
        />
        <p className="text-sm text-slate-400">
          Restoring your background removal workspace...
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-12">
      {/* Page heading */}
      <div className="space-y-3 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10">
          <Scissors className="h-7 w-7 text-cyan-300" />
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.3em] text-cyan-300">
            AI Image Editing Tool
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Background <span className="gold-text">Removal</span>
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-400">
            Remove image backgrounds automatically with AI and download
            clean transparent PNG images.
          </p>
        </div>
      </div>

      {/* Upload section */}
      <section className="glass-panel mx-auto max-w-4xl p-5 sm:p-8">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Upload your image
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              JPG, PNG or WebP · Maximum size 10 MB
            </p>
          </div>

          {file && (
            <button
              onClick={clearImage}
              className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:border-red-400/40 hover:text-red-300"
            >
              <X size={14} />
              Remove
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) =>
            handleFileChange(event.target.files?.[0])
          }
        />

        {!file ? (
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-64 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-cyan-400/30 bg-cyan-400/[0.04] px-5 text-center transition hover:border-cyan-300/70 hover:bg-cyan-400/[0.08]"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-400/10">
              <ImagePlus className="h-8 w-8 text-cyan-300" />
            </div>

            <p className="text-base font-semibold text-white">
              Click to upload an image
            </p>

            <p className="mt-2 text-sm text-slate-400">
              Select an image from your computer
            </p>

            <span className="glow-button mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
              <Upload size={16} />
              Choose Image
            </span>
          </button>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <div className="mb-3 flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">
                  {file.name}
                </p>
                <p className="text-xs text-slate-400">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>

            <img
              src={originalPreview}
              alt="Original uploaded image"
              className="mx-auto max-h-80 max-w-full rounded-xl object-contain"
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 text-xs font-medium text-cyan-300 hover:text-white"
            >
              Change image
            </button>
          </div>
        )}

        <button
          onClick={handleRemoveBackground}
          disabled={!file || loading}
          className="glow-button mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? (
            <>
              <LoaderCircle className="h-5 w-5 animate-spin" />
              Removing Background...
            </>
          ) : (
            <>
              <WandSparkles size={18} />
              Remove Background
            </>
          )}
        </button>
      </section>

      {/* Result section */}
      {resultPreview && (
        <section className="glass-panel mx-auto max-w-4xl p-5 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-emerald-300" />
                <h2 className="text-lg font-semibold text-white">
                  Your Result
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Background removed. Transparent PNG ready.
              </p>
            </div>

            <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
              Completed
            </span>
          </div>

          <div
            className="overflow-hidden rounded-2xl border border-white/10 p-4"
            style={{
              backgroundColor: "#e5e7eb",
              backgroundImage:
                "linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)",
              backgroundSize: "24px 24px",
              backgroundPosition:
                "0 0, 0 12px, 12px -12px, -12px 0px",
            }}
          >
            <img
              src={resultPreview}
              alt="Image with background removed"
              className="mx-auto max-h-[500px] max-w-full object-contain"
            />
          </div>

          {result && (
            <p className="mt-3 text-center text-xs text-slate-400">
              Image dimensions: {result.width} × {result.height}
            </p>
          )}

          <button
            onClick={handleDownload}
            className="glow-button mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold"
          >
            <Download size={18} />
            Download Transparent PNG
          </button>
        </section>
      )}
    </div>
  );
}
