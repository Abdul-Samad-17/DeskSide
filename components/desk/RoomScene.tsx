"use client";

import React from "react";
import Image from "next/image";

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
    sectionTitle: "Personal Drawer",
    xPercent: 52,
    yPercent: 48,
    zoom: 1.5,
  },
  {
    id: "laptop",
    label: "Laptop",
    sectionTitle: "Professional Drawer",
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
}

export function RoomScene({ activeHotspotId, onSelectHotspot }: RoomSceneProps) {
  // Find active hotspot config if selected
  const activeHotspot = HOTSPOTS.find((h) => h.id === activeHotspotId);

  // Compute CSS transform for camera pan + scale
  const transformStyle = activeHotspot
    ? {
        transform: `scale(${activeHotspot.zoom}) translate(${
          50 - activeHotspot.xPercent
        }%, ${50 - activeHotspot.yPercent}%)`,
        transition: "transform 600ms cubic-bezier(0.4, 0, 0.2, 1)",
      }
    : {
        transform: "scale(1) translate(0%, 0%)",
        transition: "transform 600ms cubic-bezier(0.4, 0, 0.2, 1)",
      };

  return (
    <div className="relative w-full max-w-[1200px] mx-auto aspect-[21/9] min-h-[350px] sm:min-h-[450px] rounded-2xl overflow-hidden shadow-2xl border border-[#3A4656]/60 bg-[#0F1A28]">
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
              onClick={() => onSelectHotspot(hotspot)}
              style={{
                left: `${hotspot.xPercent}%`,
                top: `${hotspot.yPercent}%`,
              }}
              aria-label={`Inspect ${hotspot.label}`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 group flex items-center justify-center transition-all duration-300 focus:outline-none ${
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
              <span className="absolute bottom-7 left-1/2 -translate-x-1/2 px-2.5 py-1 text-xs font-medium text-[#EDEAE2] bg-[#1B2A3D]/90 border border-[#3A4656] rounded-md shadow-xl whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                {hotspot.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
