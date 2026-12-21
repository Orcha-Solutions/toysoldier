"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Crosshair,
  Lock,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  UserPlus,
  Database,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup" | "reset";

interface OwnerLoginClientProps {
  authBackend: "supabase" | "local" | "none";
  defaultLocalEmail?: string;
}

export function OwnerLoginClient({
  authBackend,
  defaultLocalEmail = "owner@toysoldier.shop",
}: OwnerLoginClientProps) {
  const router = useRouter();

  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState(
    authBackend === "local" ? defaultLocalEmail : ""
  );
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authBackend === "none") {
      setError(
        "No database backend is configured. Set DATABASE_URL or Supabase keys in .env.local and restart the dev server."
      );
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (authBackend === "local") {
        const res = await fetch("/api/auth/local-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Invalid credentials");
        }
        router.push("/admin/inventory");
        router.refresh();
        return;
      }

      const supabase = createClient();

      if (mode === "signin") {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;

        router.push("/admin/inventory");
        router.refresh();
      } else if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/admin/inventory`,
          },
        });
        if (signUpError) throw signUpError;

        if (data.session) {
          router.push("/admin/inventory");
          router.refresh();
        } else {
          setMessage(
            "Account created! Check your email to confirm your Supabase account, then sign in."
          );
        }
      } else {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/auth/callback?next=/admin/inventory`,
          }
        );
        if (resetError) throw resetError;
        setMessage("Password reset link sent to your email.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication request failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#070709] bg-tactical-grid px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-red-900/50 bg-[#0b0b0f] p-8 shadow-[0_0_50px_rgba(220,38,38,0.12)]">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-red-600/50 bg-red-600 text-white shadow-[0_0_25px_rgba(220,38,38,0.4)]">
            <Crosshair className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-black tracking-wider text-white uppercase">
            TOY <span className="text-red-500">SOLDIER</span>
          </h1>
          <p className="mt-1 text-xs font-bold tracking-[0.22em] text-zinc-400 uppercase">
            {authBackend === "supabase"
              ? "Supabase Owner Portal"
              : "Owner Inventory Portal"}
          </p>
        </div>

        {authBackend === "supabase" && (
          <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
                setMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-bold tracking-wider uppercase transition-colors cursor-pointer ${
                mode === "signin"
                  ? "bg-red-600 text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
                setMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-bold tracking-wider uppercase transition-colors cursor-pointer ${
                mode === "signup"
                  ? "bg-red-600 text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Register
            </button>
          </div>
        )}

        {authBackend === "local" && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/90 p-3.5 text-xs text-zinc-300">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <div>
              <p className="font-bold uppercase text-white">
                Local PostgreSQL Mode
              </p>
              <p className="mt-1 text-zinc-400">
                Connected to local Docker Postgres. Default dev password:{" "}
                <code className="text-red-400">toysoldier_owner_dev</code>
              </p>
            </div>
          </div>
        )}

        {authBackend === "none" && (
          <div className="mb-5 rounded-xl border border-amber-600/40 bg-amber-950/20 p-4 text-xs text-amber-200">
            <p className="font-bold uppercase text-amber-400">
              Database Setup Required
            </p>
            <p className="mt-1 text-zinc-300">
              Set <code className="text-red-400">DATABASE_URL</code> (local
              Postgres) or Supabase keys in{" "}
              <code className="text-red-400">.env.local</code>.
            </p>
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-500/50 bg-red-950/40 p-3.5 text-xs text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-500/50 bg-emerald-950/40 p-3.5 text-xs text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
              Owner Email
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@toysoldier.shop"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
            />
          </div>

          {mode !== "reset" && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Password
                </label>
                {authBackend === "supabase" && mode === "signin" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("reset");
                      setError(null);
                      setMessage(null);
                    }}
                    className="text-[11px] font-semibold text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 py-3.5 text-xs font-bold tracking-widest text-white uppercase shadow-[0_0_20px_rgba(220,38,38,0.35)] transition-all hover:bg-red-500 disabled:opacity-50 cursor-pointer"
          >
            {mode === "signup" ? (
              <UserPlus className="h-4 w-4" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            <span>
              {loading
                ? "Signing In..."
                : authBackend === "local"
                ? "Sign In to Inventory"
                : mode === "signin"
                ? "Sign In with Supabase"
                : mode === "signup"
                ? "Create Supabase Account"
                : "Send Reset Link"}
            </span>
          </button>

          {mode === "reset" && (
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
                setMessage(null);
              }}
              className="w-full text-center text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
        </form>

        <div className="mt-6 border-t border-zinc-800/80 pt-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-red-400 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
