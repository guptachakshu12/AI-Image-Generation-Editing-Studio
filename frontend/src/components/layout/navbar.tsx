
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Sparkles,
  LayoutDashboard,
  WandSparkles,
  Image,
  Layers,
  History,
  RefreshCw,
  Scissors,
  Brush,
  ChevronDown,
  LogOut,
  Plus,
} from "lucide-react";

import { clearAuthToken } from "@/lib/api";

const aiTools = [
  {
    label: "Image to Image",
    href: "/image-to-image",
    icon: RefreshCw,
  },
  {
    label: "Background Removal",
    href: "/background-removal",
    icon: Scissors,
  },
  {
    label: "Inpainting",
    href: "/inpainting",
    icon: Brush,
  },
  {
    label: "Prompt Enhancer",
    href: "/prompt-enhancer",
    icon: WandSparkles,
  },
];

const libraryLinks = [
  { label: "Gallery", href: "/gallery", icon: Image },
  { label: "Collections", href: "/collections", icon: Layers },
];

function Dropdown({
  label,
  icon: Icon,
  items,
  pathname,
}: {
  label: string;
  icon: React.ElementType;
  items: {
    label: string;
    href: string;
    icon: React.ElementType;
  }[];
  pathname: string;
}) {
  const active = items.some(
    (item) => pathname.startsWith(item.href)
  );

  return (
    <details className="group relative shrink-0">
      <summary
        className={`flex cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition-all [&::-webkit-details-marker]:hidden ${
          active
            ? "bg-cyan-400/10 text-amber-200"
            : "text-slate-400 hover:bg-white/5 hover:text-white"
        }`}
      >
        <Icon size={16} />
        {label}
        <ChevronDown
          size={14}
          className="transition-transform group-open:rotate-180"
        />
      </summary>

      <div className="absolute left-0 top-full z-[100] mt-3 w-56 overflow-hidden rounded-xl border border-cyan-400/20 bg-[#0b192a] p-2 shadow-[0_12px_35px_rgba(0,0,0,0.5)]">
        {items.map((item) => {
          const ItemIcon = item.icon;

          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={(event) => {
                event.currentTarget
                  .closest("details")
                  ?.removeAttribute("open");
              }}
              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                pathname === item.href
                  ? "bg-cyan-400/10 text-amber-200"
                  : "text-slate-300 hover:bg-white/5 hover:text-cyan-300"
              }`}
            >
              <ItemIcon size={17} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </details>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    clearAuthToken();
    router.push("/login");
  };

  const overviewActive = pathname === "/dashboard";
  const createActive = pathname === "/generate";
  const historyActive = pathname === "/history";

  return (
    <header className="relative z-50 px-4 pt-4">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/20 bg-[#081525]/85 px-4 py-3 shadow-[0_8px_35px_rgba(0,120,255,0.10)] backdrop-blur-xl sm:px-6">

        {/* Brand */}
        <Link
          href="/dashboard"
          className="flex shrink-0 items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/30 bg-cyan-400/10 text-cyan-300">
            <Sparkles size={22} />
          </div>

          <div>
            <h1 className="text-sm font-bold tracking-wide text-white">
              IMAGE<span className="text-cyan-400">VERSE</span>
            </h1>
            <p className="text-[10px] tracking-[2px] text-slate-400">
              AI CREATIVE STUDIO
            </p>
          </div>
        </Link>

        {/* Navigation */}
        <div className="flex flex-1 flex-wrap items-center justify-center gap-1">

          {/* Overview */}
          <Link
            href="/dashboard"
            className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition ${
              overviewActive
                ? "border-b-2 border-amber-300 bg-cyan-400/10 text-amber-200"
                : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <LayoutDashboard size={16} />
            Overview
          </Link>

          {/* Create */}
          <Link
            href="/generate"
            className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition ${
              createActive
                ? "border-b-2 border-amber-300 bg-cyan-400/10 text-amber-200"
                : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <WandSparkles size={16} />
            Create
          </Link>

          {/* AI Tools */}
          <Dropdown
            label="AI Tools"
            icon={RefreshCw}
            items={aiTools}
            pathname={pathname}
          />

          {/* My Library */}
          <Dropdown
            label="My Library"
            icon={Layers}
            items={libraryLinks}
            pathname={pathname}
          />

          {/* History */}
          <Link
            href="/history"
            className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition ${
              historyActive
                ? "border-b-2 border-amber-300 bg-cyan-400/10 text-amber-200"
                : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <History size={16} />
            History
          </Link>
        </div>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2">

          {/* New Creation */}
          <Link
            href="/generate"
            className="glow-button flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
          >
            <Plus size={17} />
            <span className="hidden sm:inline">New Creation</span>
            <span className="sm:hidden">New</span>
          </Link>

          {/* Direct Logout */}
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="flex shrink-0 items-center gap-2 rounded-xl border border-red-400/20 bg-red-400/5 px-3 py-2.5 text-sm text-red-300 transition hover:border-red-400/40 hover:bg-red-400/10 hover:text-red-200"
          >
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
