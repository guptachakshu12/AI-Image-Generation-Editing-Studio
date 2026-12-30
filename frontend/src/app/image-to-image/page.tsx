
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ImagePlus,
  Upload,
  WandSparkles,
  Download,
  X,
  LoaderCircle,
  Sparkles,
  SlidersHorizontal,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  imageEditingAPI,
  galleryAPI,
  getAuthToken,
  getAuthUserId,
} from "@/lib/api";
import {
  saveToolDraft,
  loadToolDraft,
} from "@/lib/tool-drafts";

interface EditedImage {
  id: number;
  url: string;
  prompt: string;
  width: number;
  height: number;
  blobUrl: string;
}

interface SavedPageState {
  prompt: string;
  strength: number;
  result: Omit<EditedImage, "blobUrl"> | null;
}

const DRAFT_KEY = "image-to-image";

export default function ImageToImagePage() {
  const [file, setFile] = useState<File | null>(null);
  const [inputPreview, setInputPreview] = useState("");
  const [prompt, setPrompt] = useState("");
  const [strength, setStrength] = useState(0.7);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EditedImage | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Restore only the currently logged-in user's workspace.
  useEffect(() => {
    let cancelled = false;

    async function restorePage() {
      try {
        const currentUserId = getAuthUserId();

        if (!currentUserId) return;

        setUserId(currentUserId);

        const draft = await loadToolDraft(currentUserId, DRAFT_KEY);

        if (!draft || cancelled) return;

        const saved = draft.data as unknown as SavedPageState;

        setPrompt(saved.prompt || "");
        setStrength(
          typeof saved.strength === "number"
            ? saved.strength
            : 0.7
        );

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
            setInputPreview(URL.createObjectURL(restoredFile));
          }
        }

        if (saved.result) {
          try {
            const blobUrl = await galleryAPI.getImageBlob(
              saved.result.url
            );

            if (cancelled) {
              URL.revokeObjectURL(blobUrl);
              return;
            }

            setResult({
              ...saved.result,
              blobUrl,
            });
          } catch (error) {
            console.error("Could not restore edited result:", error);
          }
        }
      } catch (error) {
        console.error("Could not restore Image to Image workspace:", error);
        toast.error("Unable to restore your saved workspace.");
      } finally {
        if (!cancelled) {
          setRestoring(false);
        }
      }
    }

    restorePage();

    return () => {
      cancelled = true;
    };
  }, []);

  // Save the workspace under the currently logged-in user's ID.
  useEffect(() => {
    if (restoring || !userId) return;

    const savedState: SavedPageState = {
      prompt,
      strength,
      result:result
        ? {
            id: result.id,
            url: result.url,
            prompt: result.prompt,
            width: result.width,
            height: result.height,
          }
        : null,
    };

    saveToolDraft(
      userId,
      DRAFT_KEY,
      savedState as unknown as Record<string, unknown>,
      file
    ).catch((error) => {
      console.error("Could not save Image to Image workspace:", error);
    });
  }, [prompt, strength, file, result, restoring, userId]);

  // Clean up temporary image URLs.
  useEffect(() => {
    return () => {
      if (inputPreview) {
        URL.revokeObjectURL(inputPreview);
      }

      if (result?.blobUrl) {
        URL.revokeObjectURL(result.blobUrl);
      }
    };
  }, [inputPreview, result?.blobUrl]);

  const handleFile = (selectedFile?: File) => {
    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("image/")) {
      toast.error("Please select a valid image.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error("Image size must not exceed 10 MB.");
      return;
    }

    setFile(selectedFile);
    setInputPreview(URL.createObjectURL(selectedFile));
    setResult(null);
  };

  const handleRemoveFile = () => {
    setFile(null);
    setInputPreview("");
    setResult(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleEdit = async () => {
    if (!getAuthToken()) {
      toast.error("Please log in before editing an image.");
      return;
    }

    if (!file) {
      toast.error("Upload a reference image first.");
      return;
    }

    if (!prompt.trim()) {
      toast.error("Enter a prompt describing the changes.");
      return;
    }

    setLoading(true);

    try {
      const response = await imageEditingAPI.editImage({
        file,
        prompt: prompt.trim(),
        strength,
      });

      const image = response.data.image;
      const blobUrl = await galleryAPI.getImageBlob(image.url);

      setResult({
        id: image.id,
        url: image.url,
        prompt: image.prompt,
        width: image.width,
        height: image.height,
        blobUrl,
      });

      toast.success("Image edited successfully!");
    } catch (error: any) {
      const message =
        error.response?.data?.detail ||
        error.response?.data?.message ||
        "Image editing failed. Please try again.";

      if (error.response?.status === 401) {
        toast.error("Your session has expired. Please log in again.");
      } else {
        toast.error(message);
      }
    } finally {
      setLoading(false);
    }
  };

  if (restoring) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center gap-4">
        <LoaderCircle size={35} className="animate-spin text-cyan-300" />
        <p className="text-sm text-slate-400">
          Restoring your workspace...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-r from-[#0b2440]/90 via-[#10243a]/90 to-[#15243b]/90 p-7 md:p-10">
        <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative z-10 max-w-2xl">
          <div className="mb-4 flex items-center gap-2 text-cyan-300">
            <Sparkles size={19} />
            <span className="text-xs font-semibold tracking-[3px]">
              AI IMAGE TRANSFORMATION
            </span>
          </div>

          <h1 className="text-3xl font-bold text-white md:text-4xl">
            Image to Image
            <span className="gold-text"> Editing</span>
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-300 md:text-base">
            Upload an existing image and transform it with AI using your
            creative instructions.
          </p>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1fr]">
        <section className="glass-panel p-6 md:p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
              <ImagePlus size={21} />
            </div>
            <div>
              <h2 className="font-semibold text-white">Reference Image</h2>
              <p className="text-xs text-slate-400">
                Upload the image you want to transform
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(event) => handleFile(event.target.files?.[0])}
          />

          {inputPreview ? (
            <div className="relative overflow-hidden rounded-2xl border border-cyan-300/20 bg-[#071321]">
              <img
                src={inputPreview}
                alt="Reference image"
                className="max-h-[420px] w-full object-contain"
              />

              <button
                type="button"
                onClick={handleRemoveFile}
                className="absolute right-3 top-3 rounded-lg border border-white/20 bg-black/70 p-2 text-white hover:bg-red-500/80"
                title="Remove image"
              >
                <X size={17} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[320px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-cyan-300/30 bg-[#071321]/60 p-6 text-center transition hover:border-cyan-300/70 hover:bg-cyan-400/5"
            >
              <div className="mb-4 rounded-2xl bg-cyan-400/10 p-4 text-cyan-300">
                <Upload size={27} />
              </div>

              <p className="font-semibold text-white">
                Click to upload an image
              </p>

              <p className="mt-2 text-xs text-slate-400">
                PNG, JPG or WEBP · Maximum 10 MB
              </p>
            </button>
          )}

          {file && (
            <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-200">
                  {file.name}
                </p>
                <p className="text-xs text-slate-500">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-medium text-cyan-300 hover:text-white"
              >
                Change
              </button>
            </div>
          )}

          <div className="mt-7">
            <label className="mb-3 block text-sm font-semibold text-white">
              Editing Instructions
            </label>

            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              maxLength={2048}
              rows={4}
              placeholder="Example: Transform this image into a cinematic scene with warm sunset lighting and realistic details..."
              className="w-full resize-y rounded-xl border border-cyan-400/15 bg-[#071321]/80 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-300/60"
            />

            <p className="mt-2 text-right text-xs text-slate-500">
              {prompt.length}/2048
            </p>
          </div>

          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-semibold text-white">
                <SlidersHorizontal size={16} className="text-cyan-300" />
                Editing Strength
              </label>

              <span className="text-sm font-semibold text-cyan-300">
                {strength.toFixed(1)}
              </span>
            </div>

            <input
              type="range"
              min="0.1"
              max="1"
              step="0.1"
              value={strength}
              onChange={(event) => setStrength(Number(event.target.value))}
              className="w-full accent-cyan-400"
            />

            <div className="mt-2 flex justify-between text-xs text-slate-500">
              <span>Preserve original</span>
              <span>More transformation</span>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-500">
              Strength is sent to the backend and saved with the editing
              metadata. The current image provider may not apply it directly
              to the transformation.
            </p>
          </div>

          <button
            type="button"
            onClick={handleEdit}
            disabled={loading || !file || !prompt.trim()}
            className="glow-button mt-7 flex w-full items-center justify-center gap-3 rounded-xl px-5 py-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <LoaderCircle size={19} className="animate-spin" />
                Transforming Image...
              </>
            ) : (
              <>
                <WandSparkles size={19} />
                Transform Image
              </>
            )}
          </button>
        </section>

        <section className="glass-panel self-start p-6 md:p-7">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-white">Edited Result</h2>
              <p className="mt-1 text-xs text-slate-400">
                Your transformed image will appear here
              </p>
            </div>

            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] text-slate-400">
              {loading ? "PROCESSING" : result ? "COMPLETED" : "PREVIEW"}
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-cyan-300/20 bg-[#071321]/60 p-6 text-center">
              <LoaderCircle size={42} className="animate-spin text-cyan-300" />

              <h3 className="mt-5 text-lg font-semibold text-white">
                Transforming your image...
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                AI is processing your reference image.
              </p>
            </div>
          ) : result ? (
            <div className="space-y-4">
              <div
                className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-xl border border-cyan-300/20 bg-[#071321]"
                style={{ aspectRatio: `${result.width} / ${result.height}` }}
              >
                <img
                  src={result.blobUrl}
                  alt={result.prompt}
                  className="absolute inset-0 h-full w-full object-contain"
                />
              </div>

              <a
                href={result.blobUrl}
                download={`image-edit-${result.id}.png`}
                className="glow-button flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
              >
                <Download size={17} />
                Download Edited Image
              </a>
            </div>
          ) : (
            <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-dashed border-cyan-300/20 bg-[#071321]/60 p-6 text-center">
              <div className="rounded-2xl bg-cyan-400/10 p-5 text-cyan-300">
                <ImagePlus size={34} />
              </div>

              <h3 className="mt-5 font-semibold text-white">
                Your result will appear here
              </h3>

              <p className="mt-2 max-w-xs text-sm leading-6 text-slate-400">
                Upload a reference image, enter your editing instructions and
                click Transform Image.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
