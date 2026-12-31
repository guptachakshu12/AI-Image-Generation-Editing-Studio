
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Eye,
  EyeOff,
  LoaderCircle,
  LogIn,
} from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";
import toast from "react-hot-toast";

import {
  authAPI,
  setAuthToken,
  setAuthUser,
} from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      toast.error("Please enter your email and password.");
      return;
    }

    if (isRegister && !name.trim()) {
      toast.error("Please enter your name.");
      return;
    }

    setLoading(true);

    try {
      const response = isRegister
        ? await authAPI.register({
            name: name.trim(),
            email: email.trim(),
            password,
          })
        : await authAPI.login({
            email: email.trim(),
            password,
          });

      setAuthToken(response.data.access_token);
      setAuthUser(response.data.user);

      toast.success(
        isRegister
          ? "Account created successfully!"
          : "Welcome back!"
      );

      router.push("/dashboard");
    } catch (error: unknown) {
      const err = error as {
        response?: {
          data?: { detail?: string; message?: string };
        };
        message?: string;
      };

      toast.error(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          err.message ||
          "Authentication failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: {
    credential?: string;
  }) => {
    if (!credentialResponse.credential) {
      toast.error("Google did not return an authentication token.");
      return;
    }

    setGoogleLoading(true);

    try {
      const response = await authAPI.googleLogin(
        credentialResponse.credential
      );

      setAuthToken(response.data.access_token);
      setAuthUser(response.data.user);

      toast.success("Google sign-in successful!");

      router.push("/dashboard");
    } catch (error: unknown) {
      const err = error as {
        response?: {
          data?: { detail?: string; message?: string };
        };
        message?: string;
      };

      toast.error(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          err.message ||
          "Google sign-in failed."
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/10 blur-[120px]" />

      <section className="glass-panel relative z-10 w-full max-w-md p-7 sm:p-10">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/30 bg-cyan-400/10 text-cyan-300">
            <Sparkles size={30} />
          </div>

          <h1 className="text-2xl font-bold tracking-wide text-white">
            IMAGE<span className="text-cyan-400">VERSE</span>
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Your personal AI creative studio
          </p>
        </div>

        <div className="mb-7">
          <h2 className="text-xl font-semibold text-white">
            {isRegister ? "Create your account" : "Welcome back"}
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            {isRegister
              ? "Join the studio and start creating."
              : "Sign in to continue creating amazing artwork."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {isRegister && (
            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Full name
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                required
                className="w-full rounded-xl border border-cyan-400/20 bg-[#071321]/80 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/60"
              />
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm text-slate-300">
              Email address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full rounded-xl border border-cyan-400/20 bg-[#071321]/80 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/60"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="w-full rounded-xl border border-cyan-400/20 bg-[#071321]/80 px-4 py-3 pr-12 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/60"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="glow-button flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold disabled:opacity-50"
          >
            {loading ? (
              <LoaderCircle size={19} className="animate-spin" />
            ) : (
              <LogIn size={18} />
            )}

            {loading
              ? "Please wait..."
              : isRegister
                ? "Create account"
                : "Sign in"}
          </button>
        </form>

        {!isRegister && googleClientId && (
          <>
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />

              <span className="text-xs text-slate-500">
                OR CONTINUE WITH
              </span>

              <div className="h-px flex-1 bg-white/10" />
            </div>

            <div className="flex justify-center">
              {googleLoading ? (
                <div className="flex items-center gap-2 py-2 text-sm text-slate-300">
                  <LoaderCircle size={18} className="animate-spin" />
                  Signing in with Google...
                </div>
              ) : (
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => {
                    toast.error("Google sign-in was unsuccessful.");
                  }}
                  useOneTap={false}
                  theme="outline"
                  size="large"
                  shape="rectangular"
                  text="continue_with"
                  width="320"
                />
              )}
            </div>
          </>
        )}

        <div className="mt-7 text-center text-sm text-slate-400">
          {isRegister ? "Already have an account?" : "New to ImageVerse?"}{" "}

          <button
            type="button"
            onClick={() => setIsRegister(!isRegister)}
            className="font-semibold text-cyan-300 hover:text-cyan-200"
          >
            {isRegister ? "Sign in" : "Create account"}
          </button>
        </div>
      </section>
    </main>
  );
}
