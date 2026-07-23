"use client";

import React, { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { Camera, RotateCcw } from "lucide-react";

export interface HotspotConfig {
  id: "character" | "laptop" | "phone" | "controllers" | "drawer";
  label: string;
  sectionTitle: string;
  u: number; // Normalized X (0 to 1) relative to 1376px image width
  v: number; // Normalized Y (0 to 1) relative to 768px image height
  zoom: number; // Focus zoom scale
}

// Natural Dimensions of public/images/room-scene.png = 1376 x 768
export const NATURAL_WIDTH = 1376;
export const NATURAL_HEIGHT = 768;

export const HOTSPOTS: HotspotConfig[] = [
  {
    id: "character",
    label: "Character",
    sectionTitle: "Personal Info",
    u: 0.52,
    v: 0.45,
    zoom: 1.5,
  },
  {
    id: "laptop",
    label: "Laptop",
    sectionTitle: "Professional Info",
    u: 0.59,
    v: 0.42,
    zoom: 1.6,
  },
  {
    id: "phone",
    label: "Phone",
    sectionTitle: "Social Corkboard",
    u: 0.67,
    v: 0.525,
    zoom: 1.8,
  },
  {
    id: "controllers",
    label: "Game Controllers",
    sectionTitle: "Game Shelf",
    u: 0.735,
    v: 0.54,
    zoom: 1.7,
  },
  {
    id: "drawer",
    label: "Drawer Unit",
    sectionTitle: "Safe / Vault",
    u: 0.85,
    v: 0.70,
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

  // Screen viewport dimensions state
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: 1920,
    h: 1080,
  });

  // Track window resize dynamically
  useEffect(() => {
    const handleResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const activeHotspot = HOTSPOTS.find((h) => h.id === activeHotspotId);

  // Cover-fit scale & dimensions (with vertical bias to position image slightly to bottom side)
  const scale = Math.max(viewport.w / NATURAL_WIDTH, viewport.h / NATURAL_HEIGHT);
  const renderedW = NATURAL_WIDTH * scale;
  const renderedH = NATURAL_HEIGHT * scale;
  const offsetX = (viewport.w - renderedW) / 2;
  // Shift image slightly downward by adding vertical offset bias
  const offsetY = (viewport.h - renderedH) / 2 + 35;

  // Compute camera pan transform (600ms ease-in-out translation + scaling)
  let transformStyle: React.CSSProperties = {
    transform: "translate(0px, 0px) scale(1)",
    transition: "transform 600ms cubic-bezier(0.4, 0, 0.2, 1)",
  };

  if (activeHotspot) {
    const targetX = offsetX + activeHotspot.u * renderedW;
    const targetY = offsetY + activeHotspot.v * renderedH;
    const translateX = viewport.w / 2 - targetX;
    const translateY = viewport.h / 2 - targetY;

    transformStyle = {
      transform: `translate(${translateX}px, ${translateY}px) scale(${activeHotspot.zoom})`,
      transition: "transform 600ms cubic-bezier(0.4, 0, 0.2, 1)",
    };
  }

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
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#0F1A28] z-0">
      {/* Top Camera Status Indicator */}
      <div className="absolute top-20 left-6 z-30 flex items-center gap-2 bg-[#1B2A3D]/80 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-[#3A4656]/60 text-xs text-[#EDEAE2] shadow-lg">
        <Camera className="w-4 h-4 text-[#3FD1E0]" />
        <span className="font-medium">
          {activeHotspot ? `Framing: ${activeHotspot.label}` : "Camera: Full Room View"}
        </span>
        {activeHotspot && onResetView && (
          <button
            onClick={onResetView}
            className="ml-2 flex items-center gap-1 text-xs font-semibold text-[#F2B84B] hover:text-[#EDEAE2] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset View
          </button>
        )}
      </div>

      {/* Full-Bleed Pan & Zoom Container */}
      <div className="relative w-full h-full origin-center" style={transformStyle}>
        {/* Exact Cover-Fit Rendered Image Layer */}
        <div
          className="absolute overflow-hidden"
          style={{
            width: `${renderedW}px`,
            height: `${renderedH}px`,
            left: `${offsetX}px`,
            top: `${offsetY}px`,
          }}
        >
          <Image
            src="/images/room-scene.png"
            alt="Midnight Study Gaming Room"
            fill
            priority
            sizes="100vw"
            className="object-fill pointer-events-none select-none"
          />

          {/* Hotspot Markers Overlay */}
          {HOTSPOTS.map((hotspot) => {
            const isActive = activeHotspotId === hotspot.id;

            return (
              <button
                key={hotspot.id}
                onClick={() => handleHotspotClick(hotspot)}
                style={{
                  left: `${hotspot.u * 100}%`,
                  top: `${hotspot.v * 100}%`,
                }}
                aria-label={`Inspect ${hotspot.label}`}
                className={`absolute -translate-x-1/2 -translate-y-1/2 group/marker flex items-center justify-center transition-all duration-300 focus:outline-none cursor-pointer ${
                  isActive ? "z-30 scale-125" : "z-20 hover:scale-110"
                }`}
              >
                {/* Glowing Pulse Ring */}
                <span className="absolute w-9 h-9 rounded-full bg-[#3FD1E0]/40 animate-ping pointer-events-none" />
                {/* Hotspot Pin */}
                <span className="relative w-5 h-5 rounded-full bg-[#F2B84B] border-2 border-[#1B2A3D] shadow-lg flex items-center justify-center text-[10px] font-bold text-[#1B2A3D]">
                  •
                </span>
                {/* Hover Badge */}
                <span className="absolute bottom-7 left-1/2 -translate-x-1/2 px-3 py-1 text-xs font-semibold text-[#EDEAE2] bg-[#1B2A3D]/95 border border-[#3A4656] rounded-xl shadow-xl whitespace-nowrap opacity-0 group-hover/marker:opacity-100 transition-opacity pointer-events-none">
                  {hotspot.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
