"use client";

import React, { useState, useEffect } from "react";
import { CopyField } from "@/components/ui/CopyField";
import { Button } from "@/components/ui/Button";
import { Edit3, Check, Loader2, RefreshCw, Upload, FileText, Image as ImageIcon } from "lucide-react";

interface ProfessionalData {
  id?: string;
  cv_file_url: string;
  profile_photo_url: string;
  linkedin_url: string;
  github_url: string;
  portfolio_url: string;
}

export function ProfessionalForm() {
  const [data, setData] = useState<ProfessionalData | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Form states
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [cvFileUrl, setCvFileUrl] = useState("");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");

  // Upload states
  const [uploadingCv, setUploadingCv] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const fetchProfessionalInfo = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/professional");
      if (!res.ok) throw new Error("Failed to fetch");
      const json = await res.json();
      setError("");
      if (json.data) {
        setData(json.data);
        setLinkedinUrl(json.data.linkedin_url || "");
        setGithubUrl(json.data.github_url || "");
        setPortfolioUrl(json.data.portfolio_url || "");
        setCvFileUrl(json.data.cv_file_url || "");
        setProfilePhotoUrl(json.data.profile_photo_url || "");
      } else {
        // Fallback default placeholder data
        setLinkedinUrl("https://linkedin.com/in/abdul-samad-17");
        setGithubUrl("https://github.com/Abdul-Samad-17");
        setPortfolioUrl("https://abdulsamad.dev");
        setCvFileUrl("Abdul_Samad_CV_2026.pdf");
        setProfilePhotoUrl("");
      }
    } catch {
      setError("Unable to load professional details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    void fetch("/api/professional")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to fetch");
        return res.json();
      })
      .then((json) => {
        if (!active) return;

        setError("");
        if (json.data) {
          setData(json.data);
          setLinkedinUrl(json.data.linkedin_url || "");
          setGithubUrl(json.data.github_url || "");
          setPortfolioUrl(json.data.portfolio_url || "");
          setCvFileUrl(json.data.cv_file_url || "");
          setProfilePhotoUrl(json.data.profile_photo_url || "");
        } else {
          setLinkedinUrl("https://linkedin.com/in/abdul-samad-17");
          setGithubUrl("https://github.com/Abdul-Samad-17");
          setPortfolioUrl("https://abdulsamad.dev");
          setCvFileUrl("Abdul_Samad_CV_2026.pdf");
          setProfilePhotoUrl("");
        }
      })
      .catch(() => {
        if (active) setError("Unable to load professional details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "cv" | "photo"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === "cv") setUploadingCv(true);
    else setUploadingPhoto(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", type);

      const res = await fetch("/api/professional/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Upload failed");
      const json = await res.json();

      if (type === "cv") setCvFileUrl(json.url);
      else setProfilePhotoUrl(json.url);
    } catch {
      setError(`Failed to upload ${type === "cv" ? "CV" : "Profile Photo"}.`);
    } finally {
      if (type === "cv") setUploadingCv(false);
      else setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/professional", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: data?.id,
          cv_file_url: cvFileUrl,
          profile_photo_url: profilePhotoUrl,
          linkedin_url: linkedinUrl,
          github_url: githubUrl,
          portfolio_url: portfolioUrl,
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
        <span className="text-xs">Loading Laptop Drawer…</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Action Header */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider">
          {isEditing ? "Edit Professional Links & CV" : "Professional Drawer"}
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
          <button onClick={fetchProfessionalInfo} className="p-1 hover:text-white">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!isEditing ? (
        /* Read-Only View with Quick Copy Buttons */
        <div className="space-y-2.5">
          <CopyField label="LinkedIn Profile" value={linkedinUrl || "—"} />
          <CopyField label="GitHub Profile" value={githubUrl || "—"} />
          <CopyField label="Portfolio URL" value={portfolioUrl || "—"} />
          <CopyField label="CV Document Link" value={cvFileUrl || "—"} />
          {profilePhotoUrl && (
            <CopyField label="Profile Photo Link" value={profilePhotoUrl} />
          )}
        </div>
      ) : (
        /* Mobile-Responsive Edit Form */
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label
              htmlFor="linkedinUrl"
              className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1"
            >
              LinkedIn Profile URL
            </label>
            <input
              id="linkedinUrl"
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/..."
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
            />
          </div>

          <div>
            <label
              htmlFor="githubUrl"
              className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1"
            >
              GitHub Profile URL
            </label>
            <input
              id="githubUrl"
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
            />
          </div>

          <div>
            <label
              htmlFor="portfolioUrl"
              className="block text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider mb-1"
            >
              Portfolio URL
            </label>
            <input
              id="portfolioUrl"
              type="url"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://yourportfolio.com"
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#0F1A28] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
            />
          </div>

          {/* File Upload Section for CV */}
          <div className="p-3.5 rounded-xl bg-[#0F1A28]/60 border border-[#3A4656]/60 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#B7B2A6] flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#F2B84B]" /> CV / Resume PDF
              </span>
              <label
                htmlFor="cvUpload"
                className="cursor-pointer inline-flex items-center justify-center min-h-[38px] px-3 text-xs font-medium bg-[#2B2B2E] hover:bg-[#3A4656] text-[#EDEAE2] rounded-lg border border-[#3A4656] active:scale-95 transition-all"
              >
                {uploadingCv ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                ) : (
                  <Upload className="w-3.5 h-3.5 mr-1.5 text-[#3FD1E0]" />
                )}
                {uploadingCv ? "Uploading…" : "Upload PDF"}
              </label>
              <input
                id="cvUpload"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => handleFileUpload(e, "cv")}
                disabled={uploadingCv}
                className="hidden"
              />
            </div>
            <input
              type="text"
              value={cvFileUrl}
              onChange={(e) => setCvFileUrl(e.target.value)}
              placeholder="PDF URL or uploaded file link"
              className="w-full min-h-[40px] px-3 py-1.5 text-xs font-mono bg-[#1B2A3D] border border-[#3A4656] rounded-lg text-amber-200 focus:outline-none"
            />
          </div>

          {/* File Upload Section for Profile Photo */}
          <div className="p-3.5 rounded-xl bg-[#0F1A28]/60 border border-[#3A4656]/60 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#B7B2A6] flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-[#3FD1E0]" /> Profile Photo
              </span>
              <label
                htmlFor="photoUpload"
                className="cursor-pointer inline-flex items-center justify-center min-h-[38px] px-3 text-xs font-medium bg-[#2B2B2E] hover:bg-[#3A4656] text-[#EDEAE2] rounded-lg border border-[#3A4656] active:scale-95 transition-all"
              >
                {uploadingPhoto ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                ) : (
                  <Upload className="w-3.5 h-3.5 mr-1.5 text-[#3FD1E0]" />
                )}
                {uploadingPhoto ? "Uploading…" : "Upload Image"}
              </label>
              <input
                id="photoUpload"
                type="file"
                accept="image/*"
                onChange={(e) => handleFileUpload(e, "photo")}
                disabled={uploadingPhoto}
                className="hidden"
              />
            </div>
            <input
              type="text"
              value={profilePhotoUrl}
              onChange={(e) => setProfilePhotoUrl(e.target.value)}
              placeholder="Image URL or uploaded photo link"
              className="w-full min-h-[40px] px-3 py-1.5 text-xs font-mono bg-[#1B2A3D] border border-[#3A4656] rounded-lg text-amber-200 focus:outline-none"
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
