"use client";

import React, { useState } from "react";
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { ProductVisual } from "@/components/ProductVisual";
import { formatPHP } from "@/lib/format";

export function CartDrawer({
  onOrderSuccess,
}: {
  onOrderSuccess?: () => void;
}) {
  const {
    items,
    isOpen,
    setIsOpen,
    updateQuantity,
    removeItem,
    clearCart,
    subtotal,
  } = useCart();

  const [step, setStep] = useState<"cart" | "checkout" | "success">("cart");
  const [orderId, setOrderId] = useState<string>("");
  const [isDemoOrder, setIsDemoOrder] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");

  if (!isOpen) return null;

  const handleClose = () => {
    setIsOpen(false);
    if (step === "success") {
      setStep("cart");
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          items: items.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit order");
      }

      setOrderId(data.orderId);
      setIsDemoOrder(Boolean(data.demo));
      clearCart();
      setStep("success");
      onOrderSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-red-900/50 bg-[#0b0b0e] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-red-500" />
            <h2 className="text-base font-bold tracking-wider text-white uppercase">
              {step === "cart"
                ? "Tactical Loadout"
                : step === "checkout"
                ? "Dispatch Details"
                : "Order Confirmed"}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === "success" ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-red-500/40 bg-red-600/15 text-red-500">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h3 className="text-xl font-black text-white uppercase">
                Mission Order Logged
              </h3>
              <p className="mt-2 text-sm text-zinc-400">
                Thank you for gearing up with Toy Soldier. Your order reference:
              </p>
              <div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2 font-mono text-sm font-bold text-red-400">
                {orderId}
              </div>
              {isDemoOrder && (
                <p className="mt-3 text-xs text-zinc-500">
                  Preview mode: connect Supabase in <code>.env.local</code> to
                  persist orders to Postgres.
                </p>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="mt-8 w-full rounded-lg bg-red-600 py-3 text-xs font-bold tracking-wider text-white uppercase hover:bg-red-500 cursor-pointer"
              >
                Back to Armory
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="mb-3 h-12 w-12 text-zinc-700" />
              <p className="text-sm font-medium text-zinc-400">
                Your tactical cart is empty.
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                Add rifles, sidearms, or gear from the armory.
              </p>
            </div>
          ) : step === "cart" ? (
            <div className="space-y-4">
              {items.map(({ product, quantity }) => {
                const thumbUrl =
                  product.images?.[0] ?? product.image_url ?? null;

                return (
                  <div
                    key={product.id}
                    className="flex items-start gap-3 rounded-xl border border-zinc-800/90 bg-zinc-950/80 p-3.5"
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
                      <ProductVisual
                        imageUrl={thumbUrl}
                        name={product.name}
                        category={product.category}
                        className="h-full w-full"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-bold tracking-widest text-red-500 uppercase">
                        {product.category}
                      </span>
                      <h4 className="truncate text-sm font-bold text-white">
                        {product.name}
                      </h4>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {formatPHP(product.price)} each
                      </p>
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity - 1)}
                          className="flex h-7 w-7 items-center justify-center rounded border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-red-500 hover:text-white cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold text-white">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity + 1)}
                          disabled={quantity >= product.stock}
                          className="flex h-7 w-7 items-center justify-center rounded border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-red-500 hover:text-white disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-sm font-black text-white">
                        {formatPHP(product.price * quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        className="text-zinc-500 hover:text-red-500 cursor-pointer"
                        aria-label={`Remove ${product.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-red-500/50 bg-red-950/40 p-3 text-xs text-red-300">
                  {error}
                </div>
              )}
              <div>
                <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Full Name *
                </label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="John Mercer"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Email Address *
                </label>
                <input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="operator@example.com"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Phone Number
                </label>
                <input
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Shipping Address *
                </label>
                <textarea
                  required
                  rows={3}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="742 Tactical Way, Suite 4B, Austin, TX 78701"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && step !== "success" && (
          <div className="border-t border-zinc-800 bg-zinc-950/90 p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-zinc-400 uppercase">
                Subtotal
              </span>
              <span className="text-xl font-black text-white">
                {formatPHP(subtotal)}
              </span>
            </div>

            {step === "cart" ? (
              <button
                type="button"
                onClick={() => setStep("checkout")}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 py-3 text-xs font-bold tracking-wider text-white uppercase shadow-[0_0_20px_rgba(220,38,38,0.35)] hover:bg-red-500 cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep("cart")}
                  className="rounded-lg border border-zinc-700 px-4 py-3 text-xs font-bold tracking-wider text-zinc-300 uppercase hover:bg-zinc-900 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={loading}
                  className="flex-1 rounded-lg bg-red-600 py-3 text-xs font-bold tracking-wider text-white uppercase shadow-[0_0_20px_rgba(220,38,38,0.35)] hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? "Processing..." : "Place Order"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
