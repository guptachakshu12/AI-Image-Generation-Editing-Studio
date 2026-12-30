
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ImagePlus,
  Paintbrush,
  Eraser,
  RotateCcw,
  WandSparkles,
  Download,
  LoaderCircle,
  Upload,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  inpaintingAPI,
  galleryAPI,
  getAuthToken,
  getAuthUserId,
  getApiErrorMessage,
} from "@/lib/api";

import {
  saveToolDraft,
  loadToolDraft,
} from "@/lib/tool-drafts";

const DRAFT_KEY = "inpainting";

interface SavedInpaintingState {
  prompt: string;
  brushSize: number;
  tool: "brush" | "eraser";
  maskData: string;
  result: {
    id: number;
    url: string;
  } | null;
}

export default function InpaintingPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const drawingRef = useRef(false);

  const [file, setFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState("");
  const [prompt, setPrompt] = useState("");
  const [brushSize, setBrushSize] = useState(30);
  const [tool, setTool] = useState<"brush" | "eraser">("brush");
  const [loading, setLoading] = useState(false);
  const [resultUrl, setResultUrl] = useState("");
  const [resultReference, setResultReference] = useState<{
    id: number;
    url: string;
  } | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [maskData, setMaskData] = useState("");
  const [maskRevision, setMaskRevision] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);

  // Restore only the currently logged-in user's workspace.
  useEffect(() => {
    let cancelled = false;

    async function restoreWorkspace() {
      try {
        const currentUserId = getAuthUserId();

        if (!currentUserId) return;

        setUserId(currentUserId);

        const draft = await loadToolDraft(currentUserId, DRAFT_KEY);

        if (!draft || cancelled) return;

        const saved = draft.data as unknown as SavedInpaintingState;

        setPrompt(saved.prompt || "");

        setBrushSize(
          typeof saved.brushSize === "number"
            ? saved.brushSize
            : 30
        );

        setTool(saved.tool === "eraser" ? "eraser" : "brush");
        setMaskData(saved.maskData || "");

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
            setImageSrc(URL.createObjectURL(restoredFile));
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

            setResultReference(saved.result);
            setResultUrl(blobUrl);
          } catch (error) {
            console.error("Could not restore inpainting result:", error);
          }
        }
      } catch (error) {
        console.error("Could not restore inpainting workspace:", error);
        toast.error("Unable to restore your saved workspace.");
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

  // Save the workspace under the currently logged-in user's ID.
  useEffect(() => {
    if (restoring || !userId) return;

    const canvas = canvasRef.current;

    let currentMask = maskData;

    if (canvas && imageLoaded) {
      try {
        currentMask = canvas.toDataURL("image/png");
      } catch (error) {
        console.error("Could not save inpainting mask:", error);
      }
    }

    const savedState: SavedInpaintingState = {
      prompt,
      brushSize,
      tool,
      maskData: currentMask,
      result: resultReference,
    };

    saveToolDraft(
      userId,
      DRAFT_KEY,
      savedState as unknown as Record<string, unknown>,
      file
    ).catch((error) => {
      console.error("Could not save inpainting workspace:", error);
    });
  }, [
    restoring,
    userId,
    prompt,
    brushSize,
    tool,
    file,
    maskRevision,
    imageLoaded,
    resultReference,
    maskData,
  ]);

  // Release temporary browser URLs when the component unmounts.
  useEffect(() => {
    return () => {
      if (imageSrc) URL.revokeObjectURL(imageSrc);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [imageSrc, resultUrl]);

  // Restore the painted mask after the uploaded image loads.
  const restoreCanvasMask = () => {
    const canvas = canvasRef.current;
    const image = imageRef.current;

    if (!canvas || !image) return;

    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;

    setImageLoaded(true);

    if (maskData) {
      const maskImage = new Image();

      maskImage.onload = () => {
        const context = canvas.getContext("2d");

        if (context) {
          context.clearRect(0, 0, canvas.width, canvas.height);
          context.drawImage(maskImage, 0, 0, canvas.width, canvas.height);
        }
      };

      maskImage.onerror = () => {
        console.error("Could not restore the saved canvas mask.");
      };

      maskImage.src = maskData;
    }
  };

  const handleFile = (selectedFile?: File) => {
    if (!selectedFile) return;

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(
        selectedFile.type
      )
    ) {
      toast.error("Please upload a JPG, PNG, or WebP image.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error("Image must be smaller than 10 MB.");
      return;
    }

    setFile(selectedFile);
    setImageSrc(URL.createObjectURL(selectedFile));
    setImageLoaded(false);
    setMaskData("");
    setMaskRevision((value) => value + 1);
    setResultUrl("");
    setResultReference(null);
  };

  const getCanvasPoint = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();

    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDrawing = (
    event: React.PointerEvent<HTMLCanvasElement>
  ) => {
    if (!canvasRef.current) return;

    drawingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);

    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    if (!context) return;

    const point = getCanvasPoint(event);
    const scale = canvas.width / canvas.getBoundingClientRect().width;

    context.beginPath();
    context.arc(
      point.x,
      point.y,
      (brushSize * scale) / 2,
      0,
      Math.PI * 2
    );

    if (tool === "brush") {
      context.fillStyle = "#ffffff";
      context.globalCompositeOperation = "source-over";
    } else {
      context.globalCompositeOperation = "destination-out";
    }

    context.fill();
    setMaskRevision((value) => value + 1);
  };

  const draw = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    if (!context) return;

    const point = getCanvasPoint(event);
    const scale = canvas.width / canvas.getBoundingClientRect().width;

    context.lineWidth = brushSize * scale;
    context.lineCap = "round";
    context.lineJoin = "round";

    if (tool === "brush") {
      context.strokeStyle = "#ffffff";
      context.globalCompositeOperation = "source-over";
    } else {
      context.globalCompositeOperation = "destination-out";
    }

    context.lineTo(point.x, point.y);
    context.stroke();

    setMaskRevision((value) => value + 1);
  };

  const stopDrawing = () => {
    drawingRef.current = false;

    const context = canvasRef.current?.getContext("2d");
    context?.beginPath();
  };

  const clearMask = () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (canvas && context) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      setMaskData("");
      setMaskRevision((value) => value + 1);
      toast.success("Mask cleared.");
    }
  };

  const generateInpainting = async () => {
    if (!file || !canvasRef.current || !imageLoaded) {
      toast.error("Upload an image first.");
      return;
    }

    if (!prompt.trim()) {
      toast.error("Enter a prompt describing the edit.");
      return;
    }

    if (!getAuthToken()) {
      toast.error("Please log in before editing an image.");
      return;
    }

    const canvas = canvasRef.current;

    try {
      setLoading(true);

      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = canvas.width;
      maskCanvas.height = canvas.height;

      const context = maskCanvas.getContext("2d");

      if (!context) {
        throw new Error("Could not create the inpainting mask.");
      }

      context.fillStyle = "#000000";
      context.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
      context.drawImage(canvas, 0, 0);

      const maskBlob = await new Promise<Blob>((resolve, reject) => {
        maskCanvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Could not export the mask."));
        }, "image/png");
      });

      const maskFile = new File([maskBlob], "inpainting-mask.png", {
        type: "image/png",
      });

      const response = await inpaintingAPI.inpaint({
        image: file,
        mask: maskFile,
        prompt: prompt.trim(),
      });

      const generatedImage = response.data?.image;

      if (!generatedImage?.url) {
        throw new Error("The server did not return the generated image.");
      }

      const imageBlobUrl = await galleryAPI.getImageBlob(
        generatedImage.url
      );

      setResultUrl(imageBlobUrl);

      setResultReference({
        id: generatedImage.id,
        url: generatedImage.url,
      });

      toast.success("Image edited successfully!");
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Inpainting failed. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  if (restoring) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center gap-4">
        <LoaderCircle size={35} className="animate-spin text-cyan-300" />
        <p className="text-sm text-slate-400">
          Restoring your inpainting workspace...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-cyan-300">
            <Sparkles size={16} />
            AI IMAGE EDITING
          </div>

          <h1 className="text-3xl font-bold text-white sm:text-4xl">
            AI Inpainting Studio
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Paint over an area and describe what you want AI to create.
          </p>
        </div>

        <div className="glass-panel flex items-center gap-2 px-4 py-3 text-sm text-slate-300">
          <WandSparkles size={17} className="text-cyan-300" />
          Powered by AI
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <section className="glass-panel min-w-0 p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-white">Editing Canvas</h2>
              <p className="mt-1 text-xs text-slate-400">
                White strokes mark the area AI should replace.
              </p>
            </div>

            <label className="glow-button flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium">
              <Upload size={16} />
              Upload Image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => handleFile(event.target.files?.[0])}
              />
            </label>
          </div>

          {!imageSrc ? (
            <label className="flex min-h-[380px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-cyan-400/30 bg-slate-950/40 text-center transition hover:border-cyan-300/70 hover:bg-cyan-400/5">
              <div className="mb-4 rounded-2xl bg-cyan-400/10 p-5">
                <ImagePlus size={34} className="text-cyan-300" />
              </div>
              <p className="font-semibold text-white">
                Upload an image to begin
              </p>
              <p className="mt-2 text-xs text-slate-400">
                JPG, PNG or WebP · Maximum 10 MB
              </p>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => handleFile(event.target.files?.[0])}
              />
            </label>
          ) : (
            <div className="flex min-h-[380px] items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#080d17] p-3">
              <div className="relative inline-block max-w-full">
                <img
                  ref={imageRef}
                  src={imageSrc}
                  alt="Original image for inpainting"
                  onLoad={restoreCanvasMask}
                  className="block max-h-[560px] max-w-full select-none object-contain"
                  draggable={false}
                />

                <canvas
                  ref={canvasRef}
                  onPointerDown={startDrawing}
                  onPointerMove={draw}
                  onPointerUp={stopDrawing}
                  onPointerCancel={stopDrawing}
                  onPointerLeave={stopDrawing}
                  className="absolute inset-0 h-full w-full touch-none cursor-crosshair"
                />
              </div>
            </div>
          )}

          {imageSrc && (
            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-slate-950/40 p-3">
              <button
                onClick={() => setTool("brush")}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm transition ${
                  tool === "brush"
                    ? "bg-cyan-400/15 text-cyan-300 ring-1 ring-cyan-400/40"
                    : "text-slate-400 hover:bg-white/5"
                }`}
              >
                <Paintbrush size={16} />
                Brush
              </button>

              <button
                onClick={() => setTool("eraser")}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm transition ${
                  tool === "eraser"
                    ? "bg-cyan-400/15 text-cyan-300 ring-1 ring-cyan-400/40"
                    : "text-slate-400 hover:bg-white/5"
                }`}
              >
                <Eraser size={16} />
                Eraser
              </button>

              <div className="mx-1 hidden h-7 w-px bg-white/10 sm:block" />

              <div className="flex min-w-[150px] flex-1 items-center gap-3">
                <span className="whitespace-nowrap text-xs text-slate-400">
                  Brush size
                </span>
                <input
                  type="range"
                  min="5"
                  max="100"
                  value={brushSize}
                  onChange={(event) =>
                    setBrushSize(Number(event.target.value))
                  }
                  className="w-full accent-cyan-400"
                />
                <span className="w-8 text-right text-xs text-cyan-300">
                  {brushSize}
                </span>
              </div>

              <button
                onClick={clearMask}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white"
              >
                <RotateCcw size={15} />
                Clear
              </button>
            </div>
          )}

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Tip: Paint over the object or area you want to change. Use the
            eraser to correct your selection.
          </p>
        </section>

        <aside className="space-y-5">
          <section className="glass-panel p-5">
            <div className="mb-4 flex items-center gap-2">
              <WandSparkles size={19} className="text-cyan-300" />
              <h2 className="font-semibold text-white">Describe your edit</h2>
            </div>

            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              maxLength={2000}
              rows={7}
              placeholder="Example: Replace the selected area with a beautiful flower garden..."
              className="w-full resize-y rounded-xl border border-white/10 bg-slate-950/60 p-4 text-sm leading-relaxed text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/50"
            />

            <div className="mt-2 text-right text-xs text-slate-500">
              {prompt.length}/2000
            </div>

            <button
              onClick={generateInpainting}
              disabled={!file || !prompt.trim() || loading || !imageLoaded}
              className="glow-button mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Processing image...
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  Generate Edited Image
                </>
              )}
            </button>

            <p className="mt-3 text-center text-xs text-slate-500">
              Processing may take a little time.
            </p>
          </section>

          <section className="glass-panel p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-white">Generated Result</h2>
              {resultUrl && (
                <span className="text-xs text-emerald-300">Completed</span>
              )}
            </div>

            {resultUrl ? (
              <>
                <img
                  src={resultUrl}
                  alt="AI inpainting result"
                  className="max-h-[350px] w-full rounded-xl border border-white/10 object-contain"
                />

                <a
                  href={resultUrl}
                  download="ai-inpainted-image.png"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-3 text-sm font-medium text-cyan-300 transition hover:bg-cyan-400/20"
                >
                  <Download size={17} />
                  Download Image
                </a>
              </>
            ) : (
              <div className="flex min-h-[190px] flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-slate-950/30 px-4 text-center">
                <ImagePlus size={30} className="text-slate-600" />
                <p className="mt-3 text-sm text-slate-400">
                  Your edited image will appear here.
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Upload, paint and generate to see the result.
                </p>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
