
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
  UserRound,
  RefreshCw,
  Scissors,
  Brush,
  ChevronDown,
  Compass,
  Settings,
  LogOut,
  Plus,
  FileText,
  Palette,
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
    href:  "/inpainting",
    icon: Brush,
  },
  {
    label: "Prompt Enhancer",
    href: null,
    icon: WandSparkles,
  },
];

const libraryLinks = [
  { label: "Gallery", href: "/gallery", icon: Image },
  { label: "Collections", href: "/collections", icon: Layers },
];

const exploreLinks = [
  { label: "Style Presets", href: null, icon: Palette },
  { label: "Prompt Templates", href: null, icon: FileText },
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
    href: string | null;
    icon: React.ElementType;
  }[];
  pathname: string;
}) {
  const active = items.some(
    (item) => item.href && pathname.startsWith(item.href)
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

          return item.href ? (
            <Link
            key={item.label}
            href={item.href}
            onClick={(event) => {
                event.currentTarget.closest("details")?.removeAttribute("open");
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
          ) : (
            <div
              key={item.label}
              className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-3 text-sm text-slate-500"
            >
              <span className="flex items-center gap-3">
                <ItemIcon size={17} />
                {item.label}
              </span>
              <span className="text-[9px] uppercase tracking-wide text-slate-600">
                Soon
              </span>
            </div>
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

        {/* Logo */}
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

        {/* Main navigation */}
        <div className="flex flex-1 flex-wrap items-center justify-center gap-1">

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

          <Dropdown
            label="AI Tools"
            icon={RefreshCw}
            items={aiTools}
            pathname={pathname}
          />

          <Dropdown
            label="My Library"
            icon={Layers}
            items={libraryLinks}
            pathname={pathname}
          />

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

          <Dropdown
            label="Explore"
            icon={Compass}
            items={exploreLinks}
            pathname={pathname}
          />

          {/* Account dropdown */}
          <details className="group relative shrink-0">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border border-cyan-400/20 bg-white/5 px-3 py-2.5 text-sm text-slate-200 transition hover:bg-cyan-400/10 [&::-webkit-details-marker]:hidden">
              <UserRound size={17} />
              Account
              <ChevronDown
                size={14}
                className="transition-transform group-open:rotate-180"
              />
            </summary>

            <div className="absolute right-0 top-full z-[100] mt-3 w-48 rounded-xl border border-cyan-400/20 bg-[#0b192a] p-2 shadow-xl">
              <div className="mb-2 border-b border-white/10 px-3 py-2">
                <p className="text-xs font-semibold text-white">
                  My Account
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  Studio preferences
                </p>
              </div>

              <div className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-500">
                <UserRound size={16} />
                Profile
                <span className="ml-auto text-[9px]">Soon</span>
              </div>

              <div className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-500">
                <Settings size={16} />
                Settings
                <span className="ml-auto text-[9px]">Soon</span>
              </div>

              <div className="my-1 border-t border-white/10" />

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-red-300 transition hover:bg-red-400/10"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          </details>
        </div>

        {/* New creation shortcut */}
        <Link
          href="/generate"
          className="glow-button flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Plus size={17} />
          <span className="hidden sm:inline">New Creation</span>
          <span className="sm:hidden">New</span>
        </Link>

      </nav>
    </header>
  );
}
