
"use client";

import { useState } from "react";
import {
  Sparkles,
  WandSparkles,
  Copy,
  RefreshCw,
  Lightbulb,
  FileText,
  SlidersHorizontal,
  Check,
} from "lucide-react";
import toast from "react-hot-toast";
import { api, getApiErrorMessage } from "@/lib/api";
import { copyTextToClipboard } from "@/lib/copy";

interface EnhanceResponse {
  original_prompt: string;
  enhanced_prompt: string;
  suggestions: string[];
}

const styles = [
  { value: "realistic", label: "Realistic" },
  { value: "cinematic", label: "Cinematic" },
  { value: "anime", label: "Anime" },
  { value: "digital art", label: "Digital Art" },
  { value: "fantasy", label: "Fantasy" },
  { value: "3d render", label: "3D Render" },
  { value: "watercolor", label: "Watercolor" },
  { value: "minimalist", label: "Minimalist" },
  { value: "photographic", label: "Photography" },
  { value: "cyberpunk", label: "Cyberpunk" },
];

export default function PromptEnhancerPage() {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("realistic");
  const [creativity, setCreativity] = useState(0.7);
  const [result, setResult] = useState<EnhanceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleEnhance = async () => {
    if (!prompt.trim()) {
      toast.error("Enter a prompt first.");
      return;
    }

    if (prompt.trim().length < 5) {
      toast.error("Please enter a more descriptive prompt.");
      return;
    }

    setLoading(true);
    setResult(null);
    setCopied(false);

    try {
      const response = await api.post<{
        success?: boolean;
        data?: EnhanceResponse;
        original_prompt?: string;
        enhanced_prompt?: string;
        suggestions?: string[];
      }>("/api/prompt/enhance", {
        prompt: prompt.trim(),
        style,
        creativity,
      });

      const data = response.data.data || response.data;

      if (!data.enhanced_prompt) {
        throw new Error("The server did not return an enhanced prompt.");
      }

      setResult({
        original_prompt: data.original_prompt || prompt.trim(),
        enhanced_prompt: data.enhanced_prompt,
        suggestions: data.suggestions || [],
      });

      toast.success("Your prompt has been enhanced!");
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Unable to enhance your prompt.")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.enhanced_prompt) return;

    const copied = await copyTextToClipboard(
      result.enhanced_prompt
    );

    if (copied) {
      setCopied(true);
      toast.success("Enhanced prompt copied!");

      window.setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Unable to copy the prompt.");
    }
  };

  const handleReset = () => {
    setPrompt("");
    setResult(null);
    setCopied(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-12">
      <section>
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-wide text-cyan-300">
          <WandSparkles size={18} />
          AI PROMPT INTELLIGENCE
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          AI Prompt Enhancer
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
          Turn simple ideas into detailed, creative prompts. Let AI
          improve your descriptions, visual details and artistic direction.
        </p>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {/* Input panel */}
        <section className="glass-panel space-y-6 p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
              <FileText size={22} />
            </div>

            <div>
              <h2 className="font-semibold text-white">Your Prompt</h2>
              <p className="text-xs text-slate-400">
                Describe the image you want to create.
              </p>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium text-slate-200">
                Prompt description
              </label>

              <span className="text-xs text-slate-500">
                {prompt.length}/2000
              </span>
            </div>

            <textarea
              value={prompt}
              onChange={(event) =>
                setPrompt(event.target.value.slice(0, 2000))
              }
              placeholder="Example: A beautiful futuristic city at sunset..."
              rows={8}
              className="w-full resize-y rounded-xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-6 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
            />
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-200">
              <Sparkles size={16} className="text-cyan-300" />
              Artistic style
            </label>

            <select
              value={style}
              onChange={(event) => setStyle(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/50"
            >
              {styles.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <SlidersHorizontal size={16} className="text-cyan-300" />
                Creativity level
              </label>

              <span className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
                {creativity.toFixed(1)}
              </span>
            </div>

            <input
              type="range"
              min="0.1"
              max="1"
              step="0.1"
              value={creativity}
              onChange={(event) =>
                setCreativity(Number(event.target.value))
              }
              className="w-full cursor-pointer accent-cyan-400"
            />

            <div className="flex justify-between text-xs text-slate-500">
              <span>Focused</span>
              <span>Balanced</span>
              <span>Creative</span>
            </div>
          </div>

          <button
            onClick={handleEnhance}
            disabled={loading || !prompt.trim()}
            className="glow-button flex w-full items-center justify-center gap-2 rounded-xl px-5 py-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                Enhancing your prompt...
              </>
            ) : (
              <>
                <WandSparkles size={18} />
                Enhance Prompt
              </>
            )}
          </button>

          <p className="text-center text-xs text-slate-500">
            Powered by Gemini AI
          </p>
        </section>

        {/* Result panel */}
        <section className="glass-panel min-h-[480px] p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-blue-400/10 p-3 text-blue-300">
              <Lightbulb size={22} />
            </div>

            <div>
              <h2 className="font-semibold text-white">Enhanced Result</h2>
              <p className="text-xs text-slate-400">
                Your improved image generation prompt.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-80 flex-col items-center justify-center text-center">
              <div className="mb-5 rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-5">
                <WandSparkles
                  size={34}
                  className="animate-pulse text-cyan-300"
                />
              </div>

              <h3 className="font-semibold text-white">
                Improving your idea
              </h3>

              <p className="mt-2 max-w-xs text-sm leading-6 text-slate-400">
                Gemini is refining the details and artistic direction
                of your prompt.
              </p>
            </div>
          ) : result ? (
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-xs font-semibold tracking-wide text-slate-400">
                  ORIGINAL PROMPT
                </p>

                <div className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
                  <p className="text-sm leading-6 text-slate-400">
                    {result.original_prompt}
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wide text-cyan-300">
                    ENHANCED PROMPT
                  </p>

                  <span className="rounded-md bg-cyan-400/10 px-2 py-1 text-[10px] text-cyan-200">
                    AI IMPROVED
                  </span>
                </div>

                <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/[0.05] p-4">
                  <p className="whitespace-pre-wrap text-sm leading-7 text-slate-100">
                    {result.enhanced_prompt}
                  </p>
                </div>
              </div>

              {result.suggestions.length > 0 && (
                <div>
                  <p className="mb-3 text-xs font-semibold tracking-wide text-slate-400">
                    ADDITIONAL SUGGESTIONS
                  </p>

                  <ul className="space-y-2">
                    {result.suggestions.map((suggestion, index) => (
                      <li
                        key={index}
                        className="flex gap-2 rounded-lg border border-white/5 bg-white/[0.03] p-3 text-sm text-slate-300"
                      >
                        <Sparkles
                          size={15}
                          className="mt-0.5 shrink-0 text-cyan-300"
                        />
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap gap-3 border-t border-white/10 pt-5">
                <button
                  onClick={handleCopy}
                  className="glow-button flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
                >
                  {copied ? <Check size={17} /> : <Copy size={17} />}
                  {copied ? "Copied" : "Copy Enhanced Prompt"}
                </button>

                <button
                  onClick={handleReset}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-slate-300 transition hover:bg-white/5"
                >
                  <RefreshCw size={16} />
                  Start Again
                </button>
              </div>
            </div>
          ) : (
            <div className="flex min-h-80 flex-col items-center justify-center text-center">
              <div className="mb-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-slate-500">
                <WandSparkles size={34} />
              </div>

              <h3 className="font-semibold text-white">
                Your enhanced prompt will appear here
              </h3>

              <p className="mt-2 max-w-xs text-sm leading-6 text-slate-400">
                Enter your idea, select an artistic style and click
                Enhance Prompt to get started.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
