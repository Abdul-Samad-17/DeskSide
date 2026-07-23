"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { RoomScene, HOTSPOTS, HotspotConfig } from "./RoomScene";
import { MobileHotspotList } from "./MobileHotspotList";
import { Modal } from "@/components/ui/Modal";
import { CopyField } from "@/components/ui/CopyField";
import { Button } from "@/components/ui/Button";
import { LogOut, ShieldAlert, Sparkles } from "lucide-react";

export function DeskShell() {
  const router = useRouter();
  const [selectedHotspot, setSelectedHotspot] = useState<HotspotConfig | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Handle hotspot selection from panoramic scene or mobile card list
  const handleSelectHotspot = (hotspot: HotspotConfig) => {
    setSelectedHotspot(hotspot);
  };

  // Triggered when camera pan finishes (550ms)
  const handlePanComplete = (hotspot: HotspotConfig) => {
    // If vault is selected, redirect to /desk/vault entrance
    if (hotspot.id === "drawer") {
      router.push("/desk/vault");
      return;
    }
    setIsModalOpen(true);
  };

  // Close modal and reset camera position
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedHotspot(null);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/unlock");
    } catch {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1A28] text-[#EDEAE2] flex flex-col font-sans">
      {/* Navigation Header */}
      <header className="w-full border-b border-[#3A4656]/50 bg-[#1B2A3D]/90 backdrop-blur-md px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-[#B9895C] flex items-center justify-center font-bold text-[#1B2A3D] shadow-md">
            DS
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#EDEAE2] leading-none">DeskSide</h1>
            <p className="text-xs text-[#B7B2A6] mt-0.5">Study Room Vault</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => router.push("/desk/vault")}
            className="hidden sm:inline-flex"
          >
            <ShieldAlert className="w-3.5 h-3.5 mr-1.5 text-[#F2B84B]" />
            Vault
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut className="w-3.5 h-3.5 mr-1.5" />
            {isLoggingOut ? "Exiting…" : "Log Out"}
          </Button>
        </div>
      </header>

      {/* Main Room View Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 sm:py-8 flex flex-col items-center justify-center gap-6">
        {/* Helper Banner */}
        <div className="w-full max-w-[1200px] flex items-center justify-between bg-[#1B2A3D]/60 border border-[#3A4656]/50 px-4 py-2.5 rounded-xl text-xs text-[#B7B2A6]">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-[#F2B84B]" />
            <span>
              Click any highlighted room object to inspect details and copy fields.
            </span>
          </div>
          <span className="hidden sm:inline text-[#3FD1E0]">
            Panoramic Camera Pan Active
          </span>
        </div>

        {/* Desktop / Tablet Spatial Panoramic Room Scene */}
        <div className="w-full hidden md:block">
          <RoomScene
            activeHotspotId={selectedHotspot?.id || null}
            onSelectHotspot={handleSelectHotspot}
            onPanComplete={handlePanComplete}
            onResetView={() => setSelectedHotspot(null)}
          />
        </div>

        {/* Mobile Fallback View (Card List) */}
        <MobileHotspotList
          onSelectHotspot={(hotspot) => {
            if (hotspot.id === "drawer") {
              router.push("/desk/vault");
              return;
            }
            setSelectedHotspot(hotspot);
            setIsModalOpen(true);
          }}
        />
      </main>

      {/* Data Detail Modal Overlay */}
      {selectedHotspot && (
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={selectedHotspot.sectionTitle}
          subtitle={`Inspect and copy fields from ${selectedHotspot.label.toLowerCase()}`}
        >
          <div className="space-y-3">
            {/* Character / Personal Info Placeholder Data */}
            {selectedHotspot.id === "character" && (
              <>
                <CopyField label="Full Name" value="Abdul Samad" />
                <CopyField
                  label="Primary Email"
                  value="abdulsammadsardar17@gmail.com"
                />
                <CopyField
                  label="Secondary Email"
                  value="abdul.samad.work@gmail.com"
                />
                <CopyField
                  label="Phone Number"
                  value="+92 300 1234567"
                  isMonospace
                />
              </>
            )}

            {/* Laptop / Professional Info Placeholder Data */}
            {selectedHotspot.id === "laptop" && (
              <>
                <CopyField
                  label="LinkedIn Profile"
                  value="https://linkedin.com/in/abdul-samad-17"
                />
                <CopyField
                  label="GitHub Profile"
                  value="https://github.com/Abdul-Samad-17"
                />
                <CopyField
                  label="Portfolio URL"
                  value="https://abdulsamad.dev"
                />
                <CopyField
                  label="CV / Resume Document"
                  value="Abdul_Samad_CV_2026.pdf"
                />
              </>
            )}

            {/* Phone / Social Links Placeholder Data */}
            {selectedHotspot.id === "phone" && (
              <>
                <CopyField
                  label="Instagram"
                  value="https://instagram.com/abdulsamad.17"
                />
                <CopyField
                  label="Facebook"
                  value="https://facebook.com/abdulsamad.official"
                />
                <CopyField label="Snapchat" value="abdulsamad_17" />
              </>
            )}

            {/* Controllers / Gaming Placeholder Data */}
            {selectedHotspot.id === "controllers" && (
              <>
                <CopyField
                  label="PUBG Mobile Character ID"
                  value="5129847302"
                  isMonospace
                />
                <CopyField label="PUBG In-Game Name" value="DeskSideRider" />
                <CopyField label="Server / Region" value="Asia / Pakistan" />
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
