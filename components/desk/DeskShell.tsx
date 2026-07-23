"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { RoomScene, HotspotConfig } from "./RoomScene";
import { MobileHotspotList } from "./MobileHotspotList";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { PersonalForm } from "@/components/forms/PersonalForm";
import { ProfessionalForm } from "@/components/forms/ProfessionalForm";
import { GamingForm } from "@/components/forms/GamingForm";
import { SocialForm } from "@/components/forms/SocialForm";
import { LogOut, ShieldAlert } from "lucide-react";

export function DeskShell() {
  const router = useRouter();
  const [selectedHotspot, setSelectedHotspot] = useState<HotspotConfig | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleSelectHotspot = (hotspot: HotspotConfig) => {
    setSelectedHotspot(hotspot);
  };

  const handlePanComplete = (hotspot: HotspotConfig) => {
    if (hotspot.id === "drawer") {
      router.push("/desk/vault");
      return;
    }
    setIsModalOpen(true);
  };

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
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#0F1A28] text-[#EDEAE2] font-sans">
      {/* Full-Bleed Persistent Overlay Navigation Header */}
      <header className="fixed top-0 inset-x-0 z-40 border-b border-[#3A4656]/50 bg-[#1B2A3D]/80 backdrop-blur-md px-4 sm:px-6 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#B9895C] to-[#7A5236] flex items-center justify-center font-black text-[#1B2A3D] shadow-md">
            DS
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black text-[#EDEAE2] tracking-wider uppercase leading-none glow-text-lamp">
              DeskSide
            </h1>
            <p className="text-[11px] text-[#B7B2A6] mt-0.5">Study Room Scene</p>
          </div>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => router.push("/desk/vault")}
            className="min-h-[44px] px-3.5"
          >
            <ShieldAlert className="w-4 h-4 mr-1.5 text-[#F2B84B]" />
            Vault
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="min-h-[44px] px-3"
          >
            <LogOut className="w-4 h-4 mr-1.5" />
            {isLoggingOut ? "Exiting…" : "Log Out"}
          </Button>
        </div>
      </header>

      {/* Desktop / Tablet Full-Bleed Panoramic Spatial Scene */}
      <div className="w-full h-full hidden md:block">
        <RoomScene
          activeHotspotId={selectedHotspot?.id || null}
          onSelectHotspot={handleSelectHotspot}
          onPanComplete={handlePanComplete}
          onResetView={() => setSelectedHotspot(null)}
        />
      </div>

      {/* Mobile Fallback Overlay View (Card List over full-bleed room backdrop) */}
      <div className="w-full h-full md:hidden overflow-y-auto pt-20 px-4 pb-8 z-10 relative">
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
      </div>

      {/* Data Detail Modal Overlay */}
      {selectedHotspot && (
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          title={selectedHotspot.sectionTitle}
          subtitle={`Inspect and copy fields from ${selectedHotspot.label.toLowerCase()}`}
        >
          <div className="space-y-3">
            {selectedHotspot.id === "character" && <PersonalForm />}
            {selectedHotspot.id === "laptop" && <ProfessionalForm />}
            {selectedHotspot.id === "phone" && <SocialForm />}
            {selectedHotspot.id === "controllers" && <GamingForm />}
          </div>
        </Modal>
      )}
    </div>
  );
}
