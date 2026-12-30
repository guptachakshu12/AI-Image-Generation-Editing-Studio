
import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import AppShell from "@/components/layout/app-shell";
import GoogleAuthProvider from "@/components/providers/google-oauth-provider";

export const metadata: Metadata = {
  title: "AI Image Generation & Editing Studio",
  description: "Create, edit and transform images with AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <GoogleAuthProvider>
          <div className="studio-background" />
          <AppShell>{children}</AppShell>

          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: "#101d2d",
                color: "#f5f8ff",
                border: "1px solid rgba(100,190,255,.25)",
              },
            }}
          />
        </GoogleAuthProvider>
      </body>
    </html>
  );
}
