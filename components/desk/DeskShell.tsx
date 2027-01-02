"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { RoomScene, HotspotConfig } from "./RoomScene";
import { MobileHotspotList } from "./MobileHotspotList";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { PersonalForm } from "@/components/forms/PersonalForm";
import { ProfessionalForm } from "@/components/forms/ProfessionalForm";
import { GamingForm } from "@/components/forms/GamingForm";
import { SocialForm } from "@/components/forms/SocialForm";
import { Globe2, LogOut, Settings, ShieldAlert } from "lucide-react";

export function DeskShell() {
  const router = useRouter();
  const [selectedHotspot, setSelectedHotspot] = useState<HotspotConfig | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [windowWidth, setWindowWidth] = useState<number>(1200);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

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

  const handleLogout = async (scope: "local" | "global" = "local") => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setSignOutError("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signOut({ scope });
      if (error) {
        setSignOutError("Sign out could not be completed. Please try again.");
        return;
      }
      router.replace("/sign-in");
    } catch {
      setSignOutError("Sign out could not be completed. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const isDesktop = windowWidth >= 1024;
  const isTablet = windowWidth >= 600 && windowWidth < 1024;
  const isMobile = windowWidth < 600;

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

        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center space-x-1 sm:space-x-2">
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
            onClick={() => router.push("/desk/settings")}
            aria-label="Settings"
            title="Settings"
            className="min-h-[44px] px-3"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleLogout("local")}
            disabled={isLoggingOut}
            aria-label="Sign out on this device"
            title="Sign out on this device"
            className="min-h-[44px] px-3"
          >
            <LogOut className="w-4 h-4 mr-1.5" />
            {isLoggingOut ? "Exiting…" : "Log Out"}
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => handleLogout("global")}
            disabled={isLoggingOut}
            aria-label="Sign out everywhere"
            title="Sign out everywhere"
            className="min-h-[44px] px-2.5 sm:px-3"
          >
            <Globe2 className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline ml-1.5">Everywhere</span>
          </Button>
          </div>
          {signOutError ? (
            <p role="alert" className="max-w-xs text-right text-xs text-red-200">
              {signOutError}
            </p>
          ) : null}
        </div>
      </header>

      {/* Breakpoint Tier 1 & 2: Desktop (>=1024px) & Tablet (600px - 1023px) */}
      {!isMobile && (
        <div className="w-full h-full">
          <RoomScene
            activeHotspotId={selectedHotspot?.id || null}
            onSelectHotspot={handleSelectHotspot}
            onPanComplete={handlePanComplete}
            onResetView={() => setSelectedHotspot(null)}
            isTabletMode={isTablet}
          />
        </div>
      )}

      {/* Breakpoint Tier 3: Mobile (<600px) Full-Bleed Ambient Backdrop + Card List */}
      {isMobile && (
        <div className="relative w-full h-full overflow-y-auto pt-20 px-4 pb-8 z-10">
          {/* Full-Bleed Mobile Ambient Background Asset */}
          <div className="fixed inset-0 z-0 pointer-events-none">
            <Image
              src="/images/room-scene-mobile-ambient.png"
              alt="Ambient Room Backdrop"
              fill
              priority
              className="object-cover blur-sm opacity-60"
            />
            <div className="absolute inset-0 bg-[#0F1A28]/70 backdrop-blur-xs" />
          </div>

          {/* Interactive Vertical Card List Overlay */}
          <div className="relative z-10">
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
        </div>
      )}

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
