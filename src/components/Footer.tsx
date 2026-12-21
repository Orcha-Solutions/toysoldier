"use client";

import React, { useState } from "react";
import { Crosshair, Mail, CheckCircle2, Phone, Smartphone } from "lucide-react";
import { useSiteSettings } from "@/components/SiteSettingsProvider";

export function Footer() {
  const settings = useSiteSettings();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [subscribeError, setSubscribeError] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setSubscribeError(null);

    try {
      const res = await fetch("/api/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to subscribe");
      }
      setSubscribed(true);
      setEmail("");
    } catch (err) {
      setSubscribeError(
        err instanceof Error ? err.message : "Failed to subscribe"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-zinc-900 bg-black py-12 text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:items-start">
          {/* Brand + Contact + Socials */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              {settings.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.logo_url}
                  alt="Toy Soldier Logo"
                  className="h-9 w-9 rounded-lg border border-red-600/40 object-cover"
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-white">
                  <Crosshair className="h-5 w-5" />
                </div>
              )}
              <span className="text-lg font-black tracking-wider text-white uppercase">
                TOY <span className="text-red-500">SOLDIER</span>
              </span>
            </div>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-zinc-400">
              {settings.footer_description}
            </p>

            {/* Contact: Landline & Mobile Phone */}
            {(settings.landline || settings.mobile_phone) && (
              <div className="mt-4 space-y-1.5 text-xs text-zinc-300">
                {settings.landline && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-red-500 shrink-0" />
                    <span>Landline: {settings.landline}</span>
                  </div>
                )}
                {settings.mobile_phone && (
                  <div className="flex items-center gap-2">
                    <Smartphone className="h-3.5 w-3.5 text-red-500 shrink-0" />
                    <span>Phone: {settings.mobile_phone}</span>
                  </div>
                )}
              </div>
            )}

            {/* Social Media: Facebook, TikTok, YouTube */}
            <div className="mt-5 flex items-center gap-3">
              {settings.facebook_url && (
                <a
                  href={settings.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Toy Soldier on Facebook"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-red-600/60 hover:text-red-500"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                </a>
              )}

              {settings.tiktok_url && (
                <a
                  href={settings.tiktok_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Toy Soldier on TikTok"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-red-600/60 hover:text-red-500"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.3z" />
                  </svg>
                </a>
              )}

              {settings.youtube_url && (
                <a
                  href={settings.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Toy Soldier on YouTube"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-red-600/60 hover:text-red-500"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>
              )}
            </div>
          </div>

          {/* Email Subscribe */}
          <div className="md:col-span-7 md:flex md:flex-col md:items-end">
            <div className="w-full max-w-md">
              <h3 className="text-xs font-black tracking-widest text-white uppercase">
                Join the Armory Dispatch
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                Get notified about new arrivals, restocks, and exclusive deals.
              </p>

              {subscribed ? (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-600/40 bg-emerald-950/30 px-4 py-3 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    Subscribed! You&apos;ll receive our next Toy Soldier drop
                    alerts.
                  </span>
                </div>
              ) : (
                <form
                  onSubmit={handleSubscribe}
                  className="mt-4 flex flex-col gap-2 sm:flex-row"
                >
                  <div className="relative flex-1">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 pr-4 pl-9 text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-red-600 px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase shadow-[0_0_16px_rgba(220,38,38,0.3)] transition-colors hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? "Saving..." : "Subscribe"}
                  </button>
                </form>
              )}
              {subscribeError && (
                <p className="mt-2 text-xs text-red-400">{subscribeError}</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-zinc-900 pt-6 text-center text-xs text-zinc-500 sm:text-left">
          © {new Date().getFullYear()}{" "}
          <span className="font-bold text-white">TOY SOLDIER</span> Airsoft
          Shop. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
