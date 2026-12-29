
import Link from "next/link";
import {
  ArrowUpRight,
  Sparkles,
  Image as ImageIcon,
  WandSparkles,
  Eraser,
  Paintbrush,
  Clock3,
  Layers3,
  Zap,
  ImagePlus,
} from "lucide-react";

const tools = [
  {
    title: "Text to Image",
    description: "Turn your imagination into stunning visuals.",
    icon: WandSparkles,
    href: "/generate",
    color: "text-cyan-300",
    bg: "bg-cyan-400/10",
  },
  {
    title: "Image to Image",
    description: "Transform existing images with AI.",
    icon: ImagePlus,
    href: "/edit",
    color: "text-blue-300",
    bg: "bg-blue-400/10",
  },
  {
    title: "Inpainting Studio",
    description: "Select an area and creatively replace it.",
    icon: Paintbrush,
    href: "/inpainting",
    color: "text-purple-300",
    bg: "bg-purple-400/10",
  },
  {
    title: "Background Removal",
    description: "Remove backgrounds with one click.",
    icon: Eraser,
    href: "/background-removal",
    color: "text-amber-300",
    bg: "bg-amber-400/10",
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-12">

      {/* Welcome section */}
      <section className="relative overflow-hidden rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-[#102b48]/90 via-[#0b192b]/90 to-[#101326]/90 p-8 shadow-[0_15px_60px_rgba(0,120,255,0.12)] md:p-12">

        <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-cyan-400/10 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-32 right-40 h-64 w-64 rounded-full bg-amber-400/10 blur-[90px]" />

        <div className="relative z-10 max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs tracking-wide text-cyan-200">
            <Sparkles size={14} />
            YOUR AI CREATIVE SPACE
          </div>

          <h1 className="text-4xl font-bold leading-tight text-white md:text-5xl">
            Imagine it.
            <br />
            <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-amber-200 bg-clip-text text-transparent">
              Create beyond limits.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-7 text-slate-300 md:text-base">
            Bring your ideas to life with intelligent image generation,
            creative editing and powerful AI tools, all in one studio.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/generate"
              className="glow-button inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
            >
              <Sparkles size={17} />
              Start Creating
              <ArrowUpRight size={16} />
            </Link>

            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-medium text-white transition hover:bg-white/10"
            >
              <ImageIcon size={17} />
              Explore Gallery
            </Link>
          </div>
        </div>

        <div className="pointer-events-none absolute -bottom-12 -right-8 hidden h-72 w-72 items-center justify-center rounded-full border border-cyan-300/10 md:flex">
          <div className="flex h-56 w-56 items-center justify-center rounded-full border border-cyan-300/20 bg-cyan-400/5 shadow-[0_0_90px_rgba(54,169,255,0.15)]">
            <Sparkles size={85} strokeWidth={0.7} className="text-cyan-200/70" />
          </div>
        </div>
      </section>

      {/* Quick access */}
      <section>
        <div className="mb-6 flex items-end justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-[3px] text-cyan-400">
              CREATIVE WORKSPACE
            </p>
            <h2 className="text-2xl font-bold text-white">
              What would you like to create?
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Choose a tool and bring your next idea to life.
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {tools.map((tool) => {
            const Icon = tool.icon;

            return (
              <Link
                href={tool.href}
                key={tool.title}
                className="glass-panel group flex items-start gap-5 p-6 transition duration-300 hover:-translate-y-1 hover:border-cyan-300/40 hover:bg-[#142940]/80"
              >
                <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${tool.bg} ${tool.color}`}>
                  <Icon size={26} />
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-white">
                      {tool.title}
                    </h3>
                    <ArrowUpRight
                      size={19}
                      className="text-slate-500 transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-cyan-300"
                    />
                  </div>

                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    {tool.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Workspace shortcuts */}
      <section>
        <div className="mb-5">
          <p className="mb-2 text-xs font-semibold tracking-[3px] text-amber-300">
            YOUR WORKSPACE
          </p>
          <h2 className="text-2xl font-bold text-white">
            Everything in one place
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "My Gallery",
              subtitle: "Your generated creations",
              icon: ImageIcon,
              href: "/gallery",
            },
            {
              title: "Collections",
              subtitle: "Organise your artwork",
              icon: Layers3,
              href: "/collections",
            },
            {
              title: "Generation History",
              subtitle: "Revisit previous prompts",
              icon: Clock3,
              href: "/history",
            },
            {
              title: "Prompt Enhancer",
              subtitle: "Improve your creative prompts",
              icon: Zap,
              href: "/generate",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <Link
                href={item.href}
                key={item.title}
                className="glass-panel flex items-center gap-4 p-5 transition hover:border-cyan-300/40"
              >
                <Icon size={23} className="shrink-0 text-cyan-300" />
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {item.subtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

    </div>
  );
}
