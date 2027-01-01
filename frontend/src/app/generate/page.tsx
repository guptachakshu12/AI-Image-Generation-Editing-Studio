
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Sparkles,
  WandSparkles,
  ImagePlus,
  SlidersHorizontal,
  ChevronDown,
  Image as ImageIcon,
  Download,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  generationAPI,
  galleryAPI,
  getAuthToken,
  getAuthUserId,
} from "@/lib/api";

const STORAGE_KEY = "imageverse_generate_workspace_v1";

const styles = [
  { label: "Realistic", value: "realistic" },
  { label: "Cinematic", value: "cinematic" },
  { label: "Anime", value: "anime" },
  { label: "Digital Art", value: "digital-art" },
  { label: "3D Render", value: "3d-render" },
  { label: "Fantasy", value: "fantasy" },
  { label: "Watercolor", value: "watercolor" },
  { label: "Oil Painting", value: "oil-painting" },
  { label: "Pixel Art", value: "pixel-art" },
  { label: "Photography", value: "photography" },
];

const ratios = [
  { label: "Square", value: "1:1" },
  { label: "Landscape", value: "16:9" },
  { label: "Portrait", value: "9:16" },
];

interface GeneratedImage {
  id: number;
  prompt: string;
  style: string;
  width: number;
  height: number;
  sourceUrl: string;
  blobUrl: string;
}

interface SavedWorkspace {
  prompt: string;
  negativePrompt: string;
  seedInput: string;
  style: string;
  ratio: "1:1" | "16:9" | "9:16";
  quality: "standard" | "high";
  batch: number;
  showAdvanced: boolean;
  generatedImages: {
    id: number;
    prompt: string;
    style: string;
    width: number;
    height: number;
    sourceUrl: string;
  }[];
}

const createEmptyWorkspace = (): SavedWorkspace => ({
  prompt: "",
  negativePrompt: "",
  seedInput: "",
  style: "realistic",
  ratio: "1:1",
  quality: "standard",
  batch: 1,
  showAdvanced: false,
  generatedImages: [],
});

function GeneratePageContent() {
  const searchParams = useSearchParams();
  const newCreationToken = searchParams.get("new");

  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [seedInput, setSeedInput] = useState("");
  const [cachedHit, setCachedHit] = useState(false);
  const [style, setStyle] = useState("realistic");
  const [ratio, setRatio] = useState<"1:1" | "16:9" | "9:16">("1:1");
  const [quality, setQuality] = useState<"standard" | "high">("standard");
  const [batch, setBatch] = useState(1);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  // Restore the current user's workspace or start a fresh creation.
  useEffect(() => {
    let cancelled = false;

    const restoreWorkspace = async () => {
      try {
        const currentUserId = getAuthUserId();

        if (!currentUserId) {
          return;
        }

        setUserId(currentUserId);

        const storageKey = `${STORAGE_KEY}_user_${currentUserId}`;

        // New Creation should never restore the previous workspace.
        if (newCreationToken) {
          const saved = localStorage.getItem(storageKey);

          if (saved) {
            try {
              const previousWorkspace: SavedWorkspace = JSON.parse(saved);

              const hasPreviousWork =
                Boolean(previousWorkspace.prompt) ||
                Boolean(previousWorkspace.negativePrompt) ||
                (previousWorkspace.generatedImages?.length ?? 0) > 0;

              if (hasPreviousWork) {
                localStorage.setItem(
                  `${STORAGE_KEY}_previous_user_${currentUserId}`,
                  saved
                );
              }
            } catch (error) {
              console.error("Unable to preserve previous workspace:", error);
            }
          }

          const emptyWorkspace = createEmptyWorkspace();

          setPrompt(emptyWorkspace.prompt);
          setNegativePrompt(emptyWorkspace.negativePrompt);
          setSeedInput(emptyWorkspace.seedInput);
          setCachedHit(false);
          setStyle(emptyWorkspace.style);
          setRatio(emptyWorkspace.ratio);
          setQuality(emptyWorkspace.quality);
          setBatch(emptyWorkspace.batch);
          setShowAdvanced(emptyWorkspace.showAdvanced);
          setGeneratedImages([]);

          // Replace the active saved workspace with an empty one.
          localStorage.setItem(
            storageKey,
            JSON.stringify(emptyWorkspace)
          );

          setWorkspaceReady(true);
          return;
        }

        // Normal Create navigation restores the existing workspace.
        const saved = localStorage.getItem(storageKey);

        if (!saved) {
          setWorkspaceReady(true);
          return;
        }

        const data: SavedWorkspace = JSON.parse(saved);

        setPrompt(data.prompt || "");
        setNegativePrompt(data.negativePrompt || "");
        setSeedInput(
          typeof data.seedInput === "string" ? data.seedInput : ""
        );
        setStyle(data.style || "realistic");

        if (["1:1", "16:9", "9:16"].includes(data.ratio)) {
          setRatio(data.ratio);
        }

        setQuality(data.quality === "high" ? "high" : "standard");
        setBatch([1, 2, 3, 4].includes(data.batch) ? data.batch : 1);
        setShowAdvanced(Boolean(data.showAdvanced));

        if (data.generatedImages?.length) {
          const restoredImages = await Promise.allSettled(
            data.generatedImages.map(async (image) => {
              const blobUrl = await galleryAPI.getImageBlob(image.sourceUrl);

              return {
                ...image,
                blobUrl,
              };
            })
          );

          if (cancelled) {
            restoredImages.forEach((result) => {
              if (result.status === "fulfilled") {
                URL.revokeObjectURL(result.value.blobUrl);
              }
            });

            return;
          }

          const successfulImages = restoredImages
            .filter(
              (result): result is PromiseFulfilledResult<GeneratedImage> =>
                result.status === "fulfilled"
            )
            .map((result) => result.value);

          setGeneratedImages(successfulImages);
        }
      } catch (error) {
        console.error("Unable to restore Create workspace:", error);
        toast.error("Unable to load your saved workspace.");
      } finally {
        if (!cancelled) {
          setWorkspaceReady(true);
        }
      }
    };

    setWorkspaceReady(false);
    restoreWorkspace();

    return () => {
      cancelled = true;
    };
  }, [newCreationToken]);

  // Automatically save the current user's workspace.
  useEffect(() => {
    if (!workspaceReady || !userId) return;

    const workspace: SavedWorkspace = {
      prompt,
      negativePrompt,
      seedInput,
      style,
      ratio,
      quality,
      batch,
      showAdvanced,
      generatedImages: generatedImages.map((image) => ({
        id: image.id,
        prompt: image.prompt,
        style: image.style,
        width: image.width,
        height: image.height,
        sourceUrl: image.sourceUrl,
      })),
    };

    try {
      localStorage.setItem(
        `${STORAGE_KEY}_user_${userId}`,
        JSON.stringify(workspace)
      );
    } catch (error) {
      console.error("Unable to save Create workspace:", error);
    }
  }, [
    workspaceReady,
    userId,
    prompt,
    negativePrompt,
    seedInput,
    style,
    ratio,
    quality,
    batch,
    showAdvanced,
    generatedImages,
  ]);

  // Release temporary image URLs when previews change or the page unmounts.
  useEffect(() => {
    return () => {
      generatedImages.forEach((image) => {
        URL.revokeObjectURL(image.blobUrl);
      });
    };
  }, [generatedImages]);

  // Reset only the current workspace, not the saved gallery images.
  const handleReset = () => {
    if (loading) {
      toast.error("Please wait until generation finishes.");
      return;
    }

    const hasContent =
      prompt.trim() !== "" ||
      negativePrompt.trim() !== "" ||
      seedInput.trim() !== "" ||
      style !== "realistic" ||
      ratio !== "1:1" ||
      quality !== "standard" ||
      batch !== 1 ||
      showAdvanced ||
      generatedImages.length > 0;

    if (!hasContent) {
      toast("Your workspace is already empty.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to reset?"
    );

    if (!confirmed) return;

    setPrompt("");
    setNegativePrompt("");
    setSeedInput("");
    setCachedHit(false);
    setStyle("realistic");
    setRatio("1:1");
    setQuality("standard");
    setBatch(1);
    setShowAdvanced(false);
    setGeneratedImages([]);

    toast.success("Creation workspace reset.");
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter an image prompt.");
      return;
    }

    if (!getAuthToken()) {
      toast.error("Please log in before generating images.");
      return;
    }

    setLoading(true);
    setCachedHit(false);

    const parsedSeed = Number.parseInt(seedInput.trim(), 10);

    try {
      const generateResponse = await generationAPI.generate({
        prompt: prompt.trim(),
        negative_prompt: negativePrompt.trim() || undefined,
        style,
        aspect_ratio: ratio,
        quality,
        batch_size: batch,
        seed: Number.isFinite(parsedSeed) ? parsedSeed : undefined,
      });

      const responseData = generateResponse.data as {
        cached?: boolean;
        cached_images?: {
          id: number;
          url: string;
          width: number | null;
          height: number | null;
          style: string;
          prompt: string;
        }[];
      };

      const cachedImages = responseData.cached
        ? (responseData.cached_images ?? [])
        : [];

      if (cachedImages.length > 0) {
        toast.success("Loaded from saved seed — identical settings.");
      } else {
        toast.success("Generation completed. Loading your images...");
      }

      const galleryResponse = await galleryAPI.getImages({
        limit: 20,
        offset: 0,
      });

      const descriptors =
        cachedImages.length > 0
          ? cachedImages.map((image) => ({
              id: image.id,
              prompt: image.prompt,
              style: image.style,
              width: image.width ?? 1024,
              height: image.height ?? 1024,
              sourceUrl: image.url,
            }))
          : [...galleryResponse.data.images]
              .sort(
                (a, b) =>
                  new Date(b.created_at).getTime() -
                  new Date(a.created_at).getTime()
              )
              .slice(0, batch)
              .map((image) => ({
                id: image.id,
                prompt: image.prompt,
                style: image.style,
                width: image.width ?? 1024,
                height: image.height ?? 1024,
                sourceUrl: image.url,
              }));

      if (cachedImages.length > 0) {
        setCachedHit(true);
      }

      const imageResults = await Promise.allSettled(
        descriptors.map(async (image) => {
          const blobUrl = await galleryAPI.getImageBlob(image.sourceUrl);

          return {
            id: image.id,
            prompt: image.prompt,
            style: image.style,
            width: image.width,
            height: image.height,
            sourceUrl: image.sourceUrl,
            blobUrl,
          };
        })
      );

      const successfulImages = imageResults
        .filter(
          (result): result is PromiseFulfilledResult<GeneratedImage> =>
            result.status === "fulfilled"
        )
        .map((result) => result.value);

      setGeneratedImages(successfulImages);

      if (successfulImages.length === 0) {
        toast.error("Generation finished, but images could not be loaded.");
      } else {
        toast.success(`${successfulImages.length} image(s) ready!`);
      }
    } catch (error: unknown) {
      const err = error as {
        response?: {
          status?: number;
          data?: {
            detail?: string;
            message?: string;
          };
        };
        message?: string;
      };

      if (err.response?.status === 401) {
        toast.error("Session expired. Please log in again.");
      } else {
        toast.error(
          err.response?.data?.detail ||
            err.response?.data?.message ||
            err.message ||
            "Image generation failed."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <section>
        <div className="mb-3 flex items-center gap-2 text-sm text-cyan-300">
          <Sparkles size={17} />
          AI CREATION STUDIO
        </div>

        <h1 className="text-3xl font-bold text-white md:text-4xl">
          Turn imagination into
          <span className="gold-text"> reality.</span>
        </h1>

        <p className="mt-3 text-sm text-slate-400">
          Describe your vision and let AI create something extraordinary.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Generation settings */}
        <section className="glass-panel space-y-7 p-6 md:p-8">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <label className="text-sm font-semibold text-white">
                Your creative prompt
              </label>

              <button
                type="button"
                onClick={handleReset}
                disabled={loading}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RefreshCw size={13} />
                Reset
              </button>
            </div>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the image you want to create..."
              rows={6}
              maxLength={2000}
              className="w-full resize-y rounded-xl border border-cyan-400/20 bg-[#071321]/80 p-4 text-sm leading-7 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/10"
            />

            <div className="mt-2 text-right text-xs text-slate-500">
              {prompt.length}/2000 characters
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <label className="text-sm font-semibold text-white">
                Choose an artistic style
              </label>
              <span className="text-xs text-slate-500">10 presets</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {styles.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setStyle(item.value)}
                  className={`rounded-lg border px-3 py-2 text-xs transition ${
                    style === item.value
                      ? "border-cyan-300/60 bg-cyan-400/15 text-cyan-200"
                      : "border-white/10 bg-white/5 text-slate-400 hover:border-cyan-300/30 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-3 block text-sm font-semibold text-white">
              Aspect ratio
            </label>

            <div className="grid grid-cols-3 gap-3">
              {ratios.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() =>
                    setRatio(item.value as "1:1" | "16:9" | "9:16")
                  }
                  className={`rounded-xl border p-3 text-center transition ${
                    ratio === item.value
                      ? "border-cyan-300/60 bg-cyan-400/10"
                      : "border-white/10 bg-white/5 hover:border-cyan-300/30"
                  }`}
                >
                  <div className="mb-2 flex justify-center">
                    <div
                      className={`border-2 ${
                        ratio === item.value
                          ? "border-cyan-300"
                          : "border-slate-500"
                      } ${
                        item.value === "1:1"
                          ? "h-7 w-7"
                          : item.value === "16:9"
                            ? "h-6 w-10"
                            : "h-10 w-6"
                      }`}
                    />
                  </div>

                  <p className="text-xs font-semibold text-white">
                    {item.label}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-500">
                    {item.value}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex w-full items-center justify-between border-t border-white/10 pt-5 text-sm font-semibold text-slate-300"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal size={17} />
              Advanced settings
            </span>

            <ChevronDown
              size={17}
              className={`transition ${
                showAdvanced ? "rotate-180" : ""
              }`}
            />
          </button>

          {showAdvanced && (
            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm text-white">
                  Negative prompt
                </label>

                <textarea
                  value={negativePrompt}
                  onChange={(e) => setNegativePrompt(e.target.value)}
                  placeholder="Elements you don't want in the image..."
                  rows={3}
                  className="w-full rounded-xl border border-white/10 bg-[#071321]/80 p-3 text-sm text-white outline-none focus:border-cyan-400/50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-white">
                  Seed
                </label>

                <input
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                  placeholder="Random"
                  inputMode="numeric"
                  className="w-full rounded-xl border border-white/10 bg-[#071321]/80 p-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
                />

                <p className="mt-1 text-xs text-slate-500">
                  Same seed + identical settings returns the saved image.
                  Leave empty for a fresh random seed.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm text-white">
                  Quality
                </label>

                <div className="grid grid-cols-2 gap-3">
                  {(["standard", "high"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setQuality(item)}
                      className={`rounded-xl border p-3 text-sm capitalize ${
                        quality === item
                          ? "border-cyan-300/60 bg-cyan-400/10 text-cyan-200"
                          : "border-white/10 bg-white/5 text-slate-400"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm text-white">
                  Number of images
                </label>

                <div className="flex gap-2">
                  {[1, 2, 3, 4].map((number) => (
                    <button
                      key={number}
                      type="button"
                      onClick={() => setBatch(number)}
                      className={`h-10 w-12 rounded-lg border text-sm ${
                        batch === number
                          ? "border-cyan-300 bg-cyan-400/15 text-cyan-200"
                          : "border-white/10 bg-white/5 text-slate-400"
                      }`}
                    >
                      {number}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleGenerate}
            disabled={!prompt.trim() || loading}
            className="glow-button flex w-full items-center justify-center gap-3 rounded-xl px-6 py-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? (
              <>
                <LoaderCircle size={19} className="animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <WandSparkles size={19} />
                Generate {batch} {batch === 1 ? "Image" : "Images"}
                <Sparkles size={16} />
              </>
            )}
          </button>

          <p className="text-center text-xs text-slate-500">
            Selected style:{" "}
            {styles.find((item) => item.value === style)?.label} · Ratio:{" "}
            {ratio} · Quality: {quality}
          </p>
        </section>

        {/* Generated image preview */}
        <section className="glass-panel flex flex-col self-start p-6 md:p-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-semibold text-white">
              Creation Preview
            </h2>

            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] text-slate-400">
                {generatedImages.length > 0 ? "GENERATED" : "PREVIEW"}
              </span>

              {cachedHit && generatedImages.length > 0 && (
                <span className="rounded-full border border-cyan-300/30 bg-cyan-400/10 px-3 py-1 text-[10px] text-cyan-200">
                  SAVED SEED
                </span>
              )}
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-cyan-300/20 bg-[#071321]/60 p-6 text-center">
              <LoaderCircle
                size={42}
                className="animate-spin text-cyan-300"
              />

              <h3 className="mt-5 text-lg font-semibold text-white">
                Creating your artwork...
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                This can take a little while. Please keep this page open.
              </p>
            </div>
          ) : generatedImages.length > 0 ? (
            <div className="flex flex-col items-center gap-4">
              {generatedImages.map((image) => (
                <div
                  key={image.id}
                  className={`group relative w-full overflow-hidden rounded-xl border border-cyan-300/20 bg-[#071321] ${
                    image.width > image.height
                      ? "max-w-3xl"
                      : image.width === image.height
                        ? "max-w-xl"
                        : "max-w-sm"
                  }`}
                  style={{
                    aspectRatio: `${image.width} / ${image.height}`,
                  }}
                >
                  <img
                    src={image.blobUrl}
                    alt={image.prompt}
                    className="absolute inset-0 h-full w-full object-contain"
                  />

                  <a
                    href={image.blobUrl}
                    download={`studio-image-${image.id}.png`}
                    className="absolute bottom-3 right-3 rounded-lg border border-white/20 bg-black/70 p-2 text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100"
                    title="Download image"
                  >
                    <Download size={17} />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-dashed border-cyan-300/20 bg-[#071321]/60 p-6 text-center">
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-cyan-300/20 bg-cyan-400/10">
                <ImageIcon
                  size={38}
                  className="text-cyan-300/70"
                />
              </div>

              <h3 className="text-lg font-semibold text-white">
                Your artwork will appear here
              </h3>

              <p className="mt-3 max-w-xs text-sm leading-6 text-slate-400">
                Write a prompt, choose your preferred style and generate your
                first AI creation.
              </p>

              <div className="mt-8 flex flex-wrap justify-center gap-3 text-xs text-slate-500">
                <span className="rounded-lg border border-white/10 px-3 py-2">
                  {ratio}
                </span>

                <span className="rounded-lg border border-white/10 px-3 py-2 capitalize">
                  {quality} quality
                </span>

                <span className="rounded-lg border border-white/10 px-3 py-2">
                  {batch} image(s)
                </span>
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
            <ImagePlus size={15} />
            Generated images are saved to your gallery.
          </div>
        </section>
      </div>
    </div>
  );
}

export default function GeneratePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-slate-400">
          Loading your creative workspace...
        </div>
      }
    >
      <GeneratePageContent />
    </Suspense>
  );
}

