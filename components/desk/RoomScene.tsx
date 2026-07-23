"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { Camera, RotateCcw } from "lucide-react";

export interface HotspotConfig {
  id: "character" | "laptop" | "phone" | "controllers" | "drawer";
  label: string;
  sectionTitle: string;
  xPercent: number; // Position X in percentage of image width
  yPercent: number; // Position Y in percentage of image height
  zoom: number; // Target zoom scale when focused
}

export const HOTSPOTS: HotspotConfig[] = [
  {
    id: "character",
    label: "Character",
    sectionTitle: "Personal Info",
    xPercent: 52,
    yPercent: 48,
    zoom: 1.5,
  },
  {
    id: "laptop",
    label: "Laptop",
    sectionTitle: "Professional Info",
    xPercent: 60,
    yPercent: 56,
    zoom: 1.6,
  },
  {
    id: "phone",
    label: "Phone",
    sectionTitle: "Social Corkboard",
    xPercent: 66,
    yPercent: 60,
    zoom: 1.8,
  },
  {
    id: "controllers",
    label: "Game Controllers",
    sectionTitle: "Game Shelf",
    xPercent: 45,
    yPercent: 60,
    zoom: 1.7,
  },
  {
    id: "drawer",
    label: "Drawer Unit",
    sectionTitle: "Safe / Vault",
    xPercent: 78,
    yPercent: 62,
    zoom: 1.5,
  },
];

interface RoomSceneProps {
  activeHotspotId: HotspotConfig["id"] | null;
  onSelectHotspot: (hotspot: HotspotConfig) => void;
  onPanComplete?: (hotspot: HotspotConfig) => void;
  onResetView?: () => void;
}

export function RoomScene({
  activeHotspotId,
  onSelectHotspot,
  onPanComplete,
  onResetView,
}: RoomSceneProps) {
  const panTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Find active hotspot config if selected
  const activeHotspot = HOTSPOTS.find((h) => h.id === activeHotspotId);

  // Compute camera pan transform (600ms ease-in-out translation + scaling)
  const transformStyle = activeHotspot
    ? {
        transform: `translate(${50 - activeHotspot.xPercent}%, ${
          50 - activeHotspot.yPercent
        }%) scale(${activeHotspot.zoom})`,
        transition: "transform 600ms cubic-bezier(0.4, 0, 0.2, 1)",
      }
    : {
        transform: "translate(0%, 0%) scale(1)",
        transition: "transform 600ms cubic-bezier(0.4, 0, 0.2, 1)",
      };

  const handleHotspotClick = (hotspot: HotspotConfig) => {
    onSelectHotspot(hotspot);

    if (panTimerRef.current) clearTimeout(panTimerRef.current);
    panTimerRef.current = setTimeout(() => {
      if (onPanComplete) {
        onPanComplete(hotspot);
      }
    }, 550);
  };

  useEffect(() => {
    return () => {
      if (panTimerRef.current) clearTimeout(panTimerRef.current);
    };
  }, []);

  return (
    <div className="relative w-full max-w-[1200px] mx-auto aspect-[21/9] min-h-[350px] sm:min-h-[450px] rounded-2xl overflow-hidden shadow-2xl border border-[#3A4656]/60 bg-[#0F1A28] group">
      {/* Top Camera Controls Overlay */}
      <div className="absolute top-4 left-4 z-40 flex items-center gap-2 bg-[#1B2A3D]/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#3A4656]/60 text-xs text-[#EDEAE2]">
        <Camera className="w-3.5 h-3.5 text-[#3FD1E0]" />
        <span>
          {activeHotspot ? `Framing: ${activeHotspot.label}` : "Camera: Panoramic View"}
        </span>
        {activeHotspot && onResetView && (
          <button
            onClick={onResetView}
            className="ml-2 flex items-center gap-1 text-[11px] text-[#F2B84B] hover:text-[#EDEAE2] transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        )}
      </div>

      {/* Pan & Zoom Container */}
      <div className="relative w-full h-full origin-center" style={transformStyle}>
        <Image
          src="/images/room-scene.png"
          alt="Midnight Study Gaming Room"
          fill
          priority
          sizes="(max-width: 1200px) 100vw, 1200px"
          className="object-cover pointer-events-none select-none"
        />

        {/* Hotspot Markers Overlay */}
        {HOTSPOTS.map((hotspot) => {
          const isActive = activeHotspotId === hotspot.id;
          return (
            <button
              key={hotspot.id}
              onClick={() => handleHotspotClick(hotspot)}
              style={{
                left: `${hotspot.xPercent}%`,
                top: `${hotspot.yPercent}%`,
              }}
              aria-label={`Inspect ${hotspot.label}`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 group/marker flex items-center justify-center transition-all duration-300 focus:outline-none ${
                isActive ? "z-30 scale-125" : "z-20 hover:scale-110"
              }`}
            >
              {/* Glowing Pulse Ring */}
              <span className="absolute w-8 h-8 rounded-full bg-[#3FD1E0]/30 animate-ping pointer-events-none" />
              {/* Hotspot Pin */}
              <span className="relative w-5 h-5 rounded-full bg-[#F2B84B] border-2 border-[#1B2A3D] shadow-lg flex items-center justify-center text-[10px] font-bold text-[#1B2A3D]">
                •
              </span>
              {/* Hover Badge */}
              <span className="absolute bottom-7 left-1/2 -translate-x-1/2 px-2.5 py-1 text-xs font-medium text-[#EDEAE2] bg-[#1B2A3D]/95 border border-[#3A4656] rounded-md shadow-xl whitespace-nowrap opacity-0 group-hover/marker:opacity-100 transition-opacity pointer-events-none">
                {hotspot.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
