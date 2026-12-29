"use client";

import React, { useState, useEffect } from "react";
import { CopyField } from "@/components/ui/CopyField";
import { Button } from "@/components/ui/Button";
import { Plus, Edit3, Trash2, Check, Loader2, Smartphone, RefreshCw } from "lucide-react";

export interface SocialLink {
  id?: string;
  platform: string;
  url_or_handle: string;
}

export function SocialForm() {
  const [links, setLinks] = useState<SocialLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Edit / Add form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  const [platform, setPlatform] = useState("");
  const [urlOrHandle, setUrlOrHandle] = useState("");

  const fetchSocialLinks = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/social");
      if (!res.ok) throw new Error("Failed to fetch");
      const json = await res.json();
      setError("");
      if (json.data && json.data.length > 0) {
        setLinks(json.data);
      } else {
        // Fallback default placeholder list if empty
        setLinks([
          {
            id: "default-ig",
            platform: "Instagram",
            url_or_handle: "https://instagram.com/abdulsamad.17",
          },
          {
            id: "default-fb",
            platform: "Facebook",
            url_or_handle: "https://facebook.com/abdulsamad.official",
          },
          {
            id: "default-sc",
            platform: "Snapchat",
            url_or_handle: "abdulsamad_17",
          },
        ]);
      }
    } catch {
      setError("Unable to load social links.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    void fetch("/api/social")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to fetch");
        return res.json();
      })
      .then((json) => {
        if (!active) return;

        setError("");
        setLinks(
          json.data && json.data.length > 0
            ? json.data
            : [
                {
                  id: "default-ig",
                  platform: "Instagram",
                  url_or_handle: "https://instagram.com/abdulsamad.17",
                },
                {
                  id: "default-fb",
                  platform: "Facebook",
                  url_or_handle: "https://facebook.com/abdulsamad.official",
                },
                {
                  id: "default-sc",
                  platform: "Snapchat",
                  url_or_handle: "abdulsamad_17",
                },
              ]
        );
      })
      .catch(() => {
        if (active) setError("Unable to load social links.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleStartAdd = () => {
    setEditingId(null);
    setPlatform("");
    setUrlOrHandle("");
    setIsAddingNew(true);
  };

  const handleStartEdit = (link: SocialLink) => {
    setIsAddingNew(false);
    setEditingId(link.id || null);
    setPlatform(link.platform || "");
    setUrlOrHandle(link.url_or_handle || "");
  };

  const handleCancelForm = () => {
    setIsAddingNew(false);
    setEditingId(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!platform.trim() || !urlOrHandle.trim()) return;

    setSaving(true);
    setError("");

    try {
      const isUpdating = !!editingId && !editingId.startsWith("default-");
      const url = "/api/social";
      const method = isUpdating ? "PUT" : "POST";

      const payload = {
        id: isUpdating ? editingId : undefined,
        platform,
        url_or_handle: urlOrHandle,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to save");

      await fetchSocialLinks();
      handleCancelForm();
    } catch {
      setError("Failed to save social link. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (id.startsWith("default-")) {
      setLinks((prev) => prev.filter((l) => l.id !== id));
      return;
    }

    if (!confirm("Are you sure you want to delete this social link?")) return;

    setError("");
    try {
      const res = await fetch(`/api/social?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      await fetchSocialLinks();
    } catch {
      setError("Failed to delete social entry.");
    }
  };

  if (loading) {
    return (
      <div className="py-8 flex flex-col items-center justify-center space-y-2 text-[#B7B2A6]">
        <Loader2 className="w-6 h-6 animate-spin text-[#3FD1E0]" />
        <span className="text-xs">Loading Social Corkboard…</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider flex items-center gap-1.5">
          <Smartphone className="w-4 h-4 text-[#3FD1E0]" /> Social Profiles & Handles
        </span>
        {!isAddingNew && !editingId && (
          <Button
            variant="primary"
            size="sm"
            onClick={handleStartAdd}
            className="text-xs min-h-[38px] px-3"
          >
            <Plus className="w-3.5 h-3.5 mr-1" /> Add Platform
          </Button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/50 text-red-200 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button onClick={fetchSocialLinks} className="p-1 hover:text-white">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Add / Edit Form Overlay */}
      {(isAddingNew || editingId) && (
        <form onSubmit={handleSave} className="p-4 rounded-xl bg-[#0F1A28] border border-[#3A4656] space-y-3">
          <h3 className="text-xs font-semibold text-[#3FD1E0] uppercase tracking-wider">
            {isAddingNew ? "Add Social Profile" : `Edit ${platform}`}
          </h3>

          <div>
            <label htmlFor="platform" className="block text-xs font-medium text-[#B7B2A6] mb-1">
              Platform Name *
            </label>
            <input
              id="platform"
              type="text"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="e.g. Instagram, Twitter, Snapchat, Discord"
              required
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#1B2A3D] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
            />
          </div>

          <div>
            <label htmlFor="urlOrHandle" className="block text-xs font-medium text-[#B7B2A6] mb-1">
              URL or Handle *
            </label>
            <input
              id="urlOrHandle"
              type="text"
              value={urlOrHandle}
              onChange={(e) => setUrlOrHandle(e.target.value)}
              placeholder="https://instagram.com/username or @username"
              required
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#1B2A3D] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
            />
          </div>

          <div className="pt-2 flex items-center justify-end space-x-2">
            <Button type="button" variant="ghost" size="sm" onClick={handleCancelForm}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving} className="min-h-[42px] px-5">
              {saving ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Check className="w-4 h-4 mr-1.5" />}
              {editingId ? "Update Link" : "Save Link"}
            </Button>
          </div>
        </form>
      )}

      {/* Social Links Entries */}
      <div className="space-y-2.5">
        {links.map((link) => (
          <div key={link.id || link.platform} className="relative group">
            <CopyField label={link.platform} value={link.url_or_handle} />
            <div className="absolute top-2 right-12 flex items-center space-x-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => handleStartEdit(link)}
                aria-label={`Edit ${link.platform}`}
                className="w-7 h-7 flex items-center justify-center text-[#B7B2A6] hover:text-[#F2B84B] bg-[#1B2A3D] border border-[#3A4656] rounded-md transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleDelete(link.id)}
                aria-label={`Delete ${link.platform}`}
                className="w-7 h-7 flex items-center justify-center text-[#B7B2A6] hover:text-red-400 bg-[#1B2A3D] border border-[#3A4656] rounded-md transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
