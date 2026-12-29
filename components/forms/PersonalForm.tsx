"use client";

import React, { useState, useEffect } from "react";
import { CopyField } from "@/components/ui/CopyField";
import { Button } from "@/components/ui/Button";
import { Edit3, Check, Loader2, RefreshCw } from "lucide-react";

interface PersonalData {
  id?: string;
  full_name: string;
  emails: string[];
  phone_numbers: string[];
  address: string;
}

export function PersonalForm() {
  const [data, setData] = useState<PersonalData | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Form states
  const [fullName, setFullName] = useState("");
  const [emailsInput, setEmailsInput] = useState("");
  const [phonesInput, setPhonesInput] = useState("");
  const [address, setAddress] = useState("");

  const fetchPersonalInfo = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/personal");
      if (!res.ok) throw new Error("Failed to fetch");
      const json = await res.json();
      setError("");
      if (json.data) {
        setData(json.data);
        setFullName(json.data.full_name || "");
        setEmailsInput((json.data.emails || []).join(", "));
        setPhonesInput((json.data.phone_numbers || []).join(", "));
        setAddress(json.data.address || "");
      } else {
        // Default placeholders if no record in database yet
        setFullName("Abdul Samad");
        setEmailsInput("abdulsammadsardar17@gmail.com, abdul.samad.work@gmail.com");
        setPhonesInput("+92 300 1234567");
        setAddress("");
      }
    } catch {
      setError("Unable to load personal details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    void fetch("/api/personal")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to fetch");
        return res.json();
      })
      .then((json) => {
        if (!active) return;

        setError("");
        if (json.data) {
          setData(json.data);
          setFullName(json.data.full_name || "");
          setEmailsInput((json.data.emails || []).join(", "));
          setPhonesInput((json.data.phone_numbers || []).join(", "));
          setAddress(json.data.address || "");
        } else {
          setFullName("Abdul Samad");
          setEmailsInput("abdulsammadsardar17@gmail.com, abdul.samad.work@gmail.com");
          setPhonesInput("+92 300 1234567");
          setAddress("");
        }
      })
      .catch(() => {
        if (active) setError("Unable to load personal details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const emailsArray = emailsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const phonesArray = phonesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/personal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: data?.id,
          full_name: fullName,
          emails: emailsArray,
          phone_numbers: phonesArray,
          address,
        }),
      });

      if (!res.ok) throw new Error("Failed to save");
      const json = await res.json();
      setData(json.data);
      setIsEditing(false);
    } catch {
      setError("Failed to save changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-8 flex flex-col items-center justify-center space-y-2 text-[#B7B2A6]">
        <Loader2 className="w-6 h-6 animate-spin text-[#3FD1E0]" />
        <span className="text-xs">Loading Personal Drawer…</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider">
          {isEditing ? "Edit Personal Details" : "Personal Records"}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsEditing(!isEditing)}
          className="text-xs h-9 min-w-[36px]"
        >
          {isEditing ? (
            "Cancel"
          ) : (
            <>
              <Edit3 className="w-3.5 h-3.5 mr-1 text-[#F2B84B]" /> Edit
            </>
          )}
        </Button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/50 text-red-200 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button onClick={fetchPersonalInfo} className="p-1 hover:text-white">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!isEditing ? (
        /* Read-Only View with Quick Copy Buttons */
        <div className="space-y-2.5">
          <CopyField label="Full Name" value={fullName || "—"} />

          {(data?.emails && data.emails.length > 0
            ? data.emails
            : emailsInput.split(",").map((s) => s.trim()).filter(Boolean)
          ).map((email, idx) => (
            <CopyField
              key={idx}
              label={idx === 0 ? "Primary Email" : `Email #${idx + 1}`}
              value={email}
            />
          ))}

          {(data?.phone_numbers && data.phone_numbers.length > 0
            ? data.phone_numbers
            : phonesInput.split(",").map((s) => s.trim()).filter(Boolean)
          ).map((phone, idx) => (
            <CopyField
              key={idx}
              label={idx === 0 ? "Phone Number" : `Phone #${idx + 1}`}
              value={phone}
              isMonospace
            />
          ))}

          {address && <CopyField label="Address" value={address} />}
        </div>
      ) : (
        /* Mobile-Responsive Edit Form */
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label
              htmlFor="fullName"
              className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1"
            >
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Abdul Samad"
              required
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
            />
          </div>

          <div>
            <label
              htmlFor="emailsInput"
              className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1"
            >
              Emails (comma separated)
            </label>
            <input
              id="emailsInput"
              type="text"
              value={emailsInput}
              onChange={(e) => setEmailsInput(e.target.value)}
              placeholder="email1@domain.com, email2@domain.com"
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
            />
          </div>

          <div>
            <label
              htmlFor="phonesInput"
              className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1"
            >
              Phone Numbers (comma separated)
            </label>
            <input
              id="phonesInput"
              type="text"
              value={phonesInput}
              onChange={(e) => setPhonesInput(e.target.value)}
              placeholder="+92 300 1234567, +92 321 7654321"
              className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono bg-[#0F1A28] border border-[#3A4656] rounded-xl text-amber-200 focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
            />
          </div>

          <div>
            <label
              htmlFor="address"
              className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1"
            >
              Address (optional)
            </label>
            <textarea
              id="address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House #, Street, City..."
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
            />
          </div>

          <div className="pt-2 flex items-center justify-end space-x-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing(false)}
            >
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
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Saving…
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 mr-1.5" /> Save Changes
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
