
"use client";

import { usePathname } from "next/navigation";
import Navbar from "./navbar";

interface AppShellProps {
  children: React.ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/login";

  if (isLoginPage) {
    return <>{children}</>;
  }

  return (
    <div className="relative min-h-screen">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8">
        {children}
      </main>

      <footer className="mx-auto max-w-7xl border-t border-white/5 px-8 py-5 text-center text-xs text-slate-500">
        AI Image Generation & Editing Studio · Powered by AI
      </footer>
    </div>
  );
}
