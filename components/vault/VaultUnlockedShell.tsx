"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CopyField } from "@/components/ui/CopyField";
import { Button } from "@/components/ui/Button";
import {
  ShieldCheck,
  Plus,
  Edit3,
  Trash2,
  Check,
  Loader2,
  Lock,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";

export interface VaultItem {
  id?: string;
  item_key: string;
  value: string;
  notes: string;
}

export function VaultUnlockedShell() {
  const router = useRouter();

  // In-memory state ONLY — NEVER write to localStorage or sessionStorage per security spec
  const [items, setItems] = useState<VaultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Add / Edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  const [itemKey, setItemKey] = useState("");
  const [value, setValue] = useState("");
  const [notes, setNotes] = useState("");

  const fetchVaultItems = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/vault/get");

      // Gracefully handle token expiry: redirect to /desk/vault prompt
      if (res.status === 403) {
        router.push("/desk/vault");
        return;
      }

      if (!res.ok) throw new Error("Failed to fetch vault items");
      const json = await res.json();
      setError("");

      if (json.data && json.data.length > 0) {
        setItems(json.data);
      } else {
        // Fallback default placeholder item if empty
        setItems([
          {
            id: "default-cnic",
            item_key: "CNIC Number",
            value: "35202-1234567-1",
            notes: "National Identity Card Number",
          },
        ]);
      }
    } catch {
      setError("Unable to load safe contents.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    void fetch("/api/vault/get")
      .then(async (res) => {
        if (res.status === 403) {
          router.push("/desk/vault");
          return null;
        }
        if (!res.ok) throw new Error("Failed to fetch vault items");
        return res.json();
      })
      .then((json) => {
        if (!active || json === null) return;

        setError("");
        setItems(
          json.data && json.data.length > 0
            ? json.data
            : [
                {
                  id: "default-cnic",
                  item_key: "CNIC Number",
                  value: "35202-1234567-1",
                  notes: "National Identity Card Number",
                },
              ]
        );
      })
      .catch(() => {
        if (active) setError("Unable to load safe contents.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleStartAdd = () => {
    setEditingId(null);
    setItemKey("");
    setValue("");
    setNotes("");
    setIsAddingNew(true);
  };

  const handleStartEdit = (item: VaultItem) => {
    setIsAddingNew(false);
    setEditingId(item.id || null);
    setItemKey(item.item_key || "");
    setValue(item.value || "");
    setNotes(item.notes || "");
  };

  const handleCancelForm = () => {
    setIsAddingNew(false);
    setEditingId(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemKey.trim() || !value.trim()) return;

    setSaving(true);
    setError("");

    try {
      const isUpdating = !!editingId && !editingId.startsWith("default-");
      const payload = {
        id: isUpdating ? editingId : undefined,
        item_key: itemKey,
        value,
        notes,
      };

      const res = await fetch("/api/vault/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 403) {
        router.push("/desk/vault");
        return;
      }

      if (!res.ok) throw new Error("Failed to save");

      await fetchVaultItems();
      handleCancelForm();
    } catch {
      setError("Failed to encrypt and save vault item.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (id.startsWith("default-")) {
      setItems((prev) => prev.filter((i) => i.id !== id));
      return;
    }

    if (!confirm("Are you sure you want to delete this encrypted vault item?")) return;

    setError("");
    try {
      const res = await fetch("/api/vault/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "delete" }),
      });

      if (res.status === 403) {
        router.push("/desk/vault");
        return;
      }

      if (!res.ok) throw new Error("Failed to delete");
      await fetchVaultItems();
    } catch {
      setError("Failed to delete vault entry.");
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1A28] text-[#EDEAE2] flex flex-col font-sans">
      {/* Vault Navigation Header */}
      <header className="w-full border-b border-[#3A4656]/50 bg-[#1B2A3D]/90 backdrop-blur-md px-4 sm:px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/desk")}
            className="text-xs min-h-[38px] px-2.5"
          >
            <ArrowLeft className="w-4 h-4 mr-1 text-[#3FD1E0]" /> Desk
          </Button>
          <div className="flex items-center space-x-2 border-l border-[#3A4656] pl-3">
            <ShieldCheck className="w-5 h-5 text-[#5DCAA5]" />
            <div>
              <h1 className="text-base sm:text-lg font-bold text-[#EDEAE2] leading-none">
                Safe Unlocked
              </h1>
              <p className="text-[11px] text-[#5DCAA5] mt-0.5 font-medium">
                AES-256-GCM Encrypted
              </p>
            </div>
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => router.push("/desk/vault")}
          className="text-xs min-h-[38px]"
        >
          <Lock className="w-3.5 h-3.5 mr-1 text-[#F2B84B]" /> Lock Safe
        </Button>
      </header>

      {/* Main Vault Content Area */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 sm:py-8 space-y-6">
        {/* Token Expiry Banner */}
        <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-[#5DCAA5]/40 text-xs text-[#EDEAE2] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-[#5DCAA5] shrink-0" />
            <span>
              10-Minute Vault Session Active. Decrypted values reside strictly in component memory.
            </span>
          </div>
          {!isAddingNew && !editingId && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleStartAdd}
              className="text-xs min-h-[38px] px-3 shrink-0"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Secret
            </Button>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/50 text-red-200 text-xs flex items-center justify-between">
            <span>{error}</span>
            <button onClick={fetchVaultItems} className="p-1 hover:text-white">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center space-y-2 text-[#B7B2A6]">
            <Loader2 className="w-6 h-6 animate-spin text-[#5DCAA5]" />
            <span className="text-xs">Decrypting Safe Contents…</span>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Add / Edit Form Overlay */}
            {(isAddingNew || editingId) && (
              <form
                onSubmit={handleSave}
                className="p-4 rounded-xl bg-[#1B2A3D] border border-[#3A4656] space-y-3.5 shadow-xl"
              >
                <h3 className="text-xs font-semibold text-[#5DCAA5] uppercase tracking-wider">
                  {isAddingNew ? "Add New Encrypted Item" : `Edit ${itemKey}`}
                </h3>

                <div>
                  <label htmlFor="itemKey" className="block text-xs font-medium text-[#B7B2A6] mb-1">
                    Item Name / Key *
                  </label>
                  <input
                    id="itemKey"
                    type="text"
                    value={itemKey}
                    onChange={(e) => setItemKey(e.target.value)}
                    placeholder="e.g. CNIC Number, Bank PIN, Master Key"
                    required
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#5DCAA5]/50"
                  />
                </div>

                <div>
                  <label htmlFor="value" className="block text-xs font-medium text-[#B7B2A6] mb-1">
                    Secret Value (Will be encrypted with AES-256-GCM) *
                  </label>
                  <input
                    id="value"
                    type="text"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder="35202-1234567-1"
                    required
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono bg-[#0F1A28] border border-[#3A4656] rounded-xl text-amber-200 focus:outline-none focus:ring-2 focus:ring-[#5DCAA5]/50"
                  />
                </div>

                <div>
                  <label htmlFor="notes" className="block text-xs font-medium text-[#B7B2A6] mb-1">
                    Notes (optional)
                  </label>
                  <input
                    id="notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Context or instructions"
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#5DCAA5]/50"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end space-x-2">
                  <Button type="button" variant="ghost" size="sm" onClick={handleCancelForm}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={saving}
                    className="min-h-[42px] px-5"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4 mr-1.5" />
                    )}
                    {editingId ? "Update Secret" : "Encrypt & Save"}
                  </Button>
                </div>
              </form>
            )}

            {/* Encrypted Vault Item List */}
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id || item.item_key}
                  className="p-4 rounded-xl bg-[#1B2A3D]/70 border border-[#3A4656]/60 space-y-2.5 shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-[#EDEAE2] flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-[#5DCAA5]" />
                        {item.item_key}
                      </h4>
                      {item.notes && (
                        <p className="text-xs text-[#B7B2A6] mt-0.5">{item.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handleStartEdit(item)}
                        aria-label={`Edit ${item.item_key}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#B7B2A6] hover:text-[#F2B84B] rounded-lg transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        aria-label={`Delete ${item.item_key}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#B7B2A6] hover:text-red-400 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <CopyField
                    label={item.item_key}
                    value={item.value}
                    isMonospace
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
