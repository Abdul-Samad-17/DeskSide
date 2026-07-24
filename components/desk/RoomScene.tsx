"use client";

import React, { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Camera, RotateCcw, Crosshair, Copy, Check, Trash2 } from "lucide-react";

export interface HotspotConfig {
  id: "character" | "laptop" | "phone" | "controllers" | "drawer";
  label: string;
  sectionTitle: string;
  u: number; // Normalized X (0 to 1) relative to natural image width
  v: number; // Normalized Y (0 to 1) relative to natural image height
  zoom: number; // Focus zoom scale
}

export const NATURAL_WIDTH = 1376;
export const NATURAL_HEIGHT = 768;

export interface CalibratedPoint {
  id: number;
  label: string;
  u: string;
  v: string;
  pxX: number;
  pxY: number;
}

// Measured Desktop Hotspot Coordinates (Exact calibration readouts from user click calibration)
export const HOTSPOTS: HotspotConfig[] = [
  {
    id: "character",
    label: "Character",
    sectionTitle: "Personal Info",
    u: 0.6526,
    v: 0.4753,
    zoom: 1.5,
  },
  {
    id: "laptop",
    label: "Laptop",
    sectionTitle: "Professional Info",
    u: 0.6948,
    v: 0.5205,
    zoom: 1.6,
  },
  {
    id: "phone",
    label: "Phone",
    sectionTitle: "Social Corkboard",
    u: 0.737,
    v: 0.5866,
    zoom: 1.8,
  },
  {
    id: "controllers",
    label: "Game Controllers",
    sectionTitle: "Game Shelf",
    u: 0.7709,
    v: 0.5897,
    zoom: 1.7,
  },
  {
    id: "drawer",
    label: "Drawer Unit",
    sectionTitle: "Safe / Vault",
    u: 0.8354,
    v: 0.6664,
    zoom: 1.5,
  },
];

interface RoomSceneProps {
  activeHotspotId: HotspotConfig["id"] | null;
  onSelectHotspot: (hotspot: HotspotConfig) => void;
  onPanComplete?: (hotspot: HotspotConfig) => void;
  onResetView?: () => void;
  isTabletMode?: boolean;
}

export function RoomScene({
  activeHotspotId,
  onSelectHotspot,
  onPanComplete,
  onResetView,
  isTabletMode = false,
}: RoomSceneProps) {
  const searchParams = useSearchParams();

  // Calibration mode gated to dev environment only
  const isCalibrateMode =
    process.env.NODE_ENV !== "production" && searchParams
      ? searchParams.get("calibrate") === "1"
      : false;

  const panTimerRef = useRef<NodeJS.Timeout | null>(null);
  const imageContainerRef = useRef<HTMLDivElement | null>(null);

  // Screen viewport dimensions state
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: 1920,
    h: 1080,
  });

  // Calibration state
  const [cursorPos, setCursorPos] = useState<{ u: string; v: string; xPx: number; yPx: number }>({
    u: "0.0000",
    v: "0.0000",
    xPx: 0,
    yPx: 0,
  });
  const [calibratedPoints, setCalibratedPoints] = useState<CalibratedPoint[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<boolean>(false);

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
  const offsetY = (viewport.h - renderedH) / 2 + 35;

  // Compute camera pan transform (600ms ease-in-out translation + scaling)
  let transformStyle: React.CSSProperties = {
    transform: "translate(0px, 0px) scale(1)",
    transition: "transform 600ms cubic-bezier(0.4, 0, 0.2, 1)",
  };

  if (activeHotspot && !isTabletMode && !isCalibrateMode) {
    const targetX = offsetX + activeHotspot.u * renderedW;
    const targetY = offsetY + activeHotspot.v * renderedH;
    const translateX = viewport.w / 2 - targetX;
    const translateY = viewport.h / 2 - targetY;

    transformStyle = {
      transform: `translate(${translateX}px, ${translateY}px) scale(${activeHotspot.zoom})`,
      transition: "transform 600ms cubic-bezier(0.4, 0, 0.2, 1)",
    };
  }

  // Handle Mouse Move during Calibration Mode
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isCalibrateMode || !imageContainerRef.current) return;
    const rect = imageContainerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const uVal = Math.min(Math.max(mouseX / rect.width, 0), 1);
    const vVal = Math.min(Math.max(mouseY / rect.height, 0), 1);

    setCursorPos({
      u: uVal.toFixed(4),
      v: vVal.toFixed(4),
      xPx: Math.round(uVal * NATURAL_WIDTH),
      yPx: Math.round(vVal * NATURAL_HEIGHT),
    });
  };

  // Handle Image Click during Calibration Mode
  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isCalibrateMode || !imageContainerRef.current) return;
    const rect = imageContainerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const uVal = Math.min(Math.max(mouseX / rect.width, 0), 1);
    const vVal = Math.min(Math.max(mouseY / rect.height, 0), 1);

    const labels = ["Character", "Laptop", "Phone", "Game Controllers", "Drawer Unit"];
    const label = labels[calibratedPoints.length] || `Object ${calibratedPoints.length + 1}`;

    const newPoint: CalibratedPoint = {
      id: Date.now(),
      label,
      u: uVal.toFixed(4),
      v: vVal.toFixed(4),
      pxX: Math.round(uVal * NATURAL_WIDTH),
      pxY: Math.round(vVal * NATURAL_HEIGHT),
    };

    setCalibratedPoints((prev) => [...prev, newPoint]);
  };

  const handleCopyCalibration = () => {
    const formatted = calibratedPoints
      .map((p) => `${p.label}: u: ${p.u}, v: ${p.v} (Pixel: ${p.pxX}x${p.pxY})`)
      .join("\n");

    navigator.clipboard.writeText(formatted);
    setCopiedIndex(true);
    setTimeout(() => setCopiedIndex(false), 2000);
  };

  const handleHotspotClick = (hotspot: HotspotConfig) => {
    if (isCalibrateMode) return;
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

  // Image source based on mode / tablet
  const imgSrc = isTabletMode
    ? "/images/room-scene-desk-focus.png"
    : "/images/room-scene-wide.png";

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#0F1A28] z-0">
      {/* Calibration Mode Banner & Live Cursor Readout */}
      {isCalibrateMode && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#1B2A3D]/95 border border-[#F2B84B] px-5 py-2.5 rounded-2xl shadow-2xl flex items-center space-x-4 text-xs font-mono">
          <div className="flex items-center space-x-2 text-[#F2B84B]">
            <Crosshair className="w-4 h-4 animate-spin" />
            <span className="font-bold uppercase tracking-wider">Calibration Mode</span>
          </div>
          <div className="text-[#EDEAE2]">
            <span>
              Live: <strong className="text-amber-300">u: {cursorPos.u}</strong>,{" "}
              <strong className="text-amber-300">v: {cursorPos.v}</strong>
            </span>
            <span className="text-[#B7B2A6] ml-2">
              ({cursorPos.xPx}px × {cursorPos.yPx}px)
            </span>
          </div>
        </div>
      )}

      {/* Calibration Clicked Points Log HUD */}
      {isCalibrateMode && calibratedPoints.length > 0 && (
        <div className="fixed bottom-6 left-6 z-50 w-80 bg-[#1B2A3D]/95 border border-[#3A4656] p-4 rounded-2xl shadow-2xl space-y-3 font-mono text-xs max-h-[50vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-[#3A4656] pb-2">
            <span className="font-bold text-[#F2B84B]">Measured Coordinates ({calibratedPoints.length})</span>
            <div className="flex items-center space-x-1">
              <button
                onClick={handleCopyCalibration}
                className="p-1.5 rounded-lg bg-[#5DCAA5]/20 text-[#5DCAA5] hover:bg-[#5DCAA5]/30 transition-colors"
                title="Copy Measured Coordinates"
              >
                {copiedIndex ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setCalibratedPoints([])}
                className="p-1.5 rounded-lg bg-red-950/40 text-red-400 hover:bg-red-900/50 transition-colors"
                title="Clear Points"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {calibratedPoints.map((pt, idx) => (
              <div key={pt.id} className="p-2 rounded-lg bg-[#0F1A28] border border-[#3A4656]/50 space-y-0.5">
                <div className="flex justify-between text-[#EDEAE2] font-semibold">
                  <span>{idx + 1}. {pt.label}</span>
                  <span className="text-amber-300">u: {pt.u}, v: {pt.v}</span>
                </div>
                <div className="text-[10px] text-[#B7B2A6]">
                  Pixel: {pt.pxX}px × {pt.pxY}px
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Camera Status Indicator */}
      {!isCalibrateMode && (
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
      )}

      {/* Full-Bleed Pan & Zoom Container */}
      <div className="relative w-full h-full origin-center" style={transformStyle}>
        {/* Exact Cover-Fit Rendered Image Layer */}
        <div
          ref={imageContainerRef}
          onMouseMove={handleMouseMove}
          onClick={handleContainerClick}
          className={`absolute overflow-hidden ${isCalibrateMode ? "cursor-crosshair" : ""}`}
          style={{
            width: `${renderedW}px`,
            height: `${renderedH}px`,
            left: `${offsetX}px`,
            top: `${offsetY}px`,
          }}
        >
          <picture>
            <source media="(min-width: 1024px)" srcSet="/images/room-scene-wide.png" />
            <source media="(min-width: 600px)" srcSet="/images/room-scene-desk-focus.png" />
            <img
              src={imgSrc}
              alt="Midnight Study Gaming Room"
              className="w-full h-full object-fill pointer-events-none select-none"
            />
          </picture>

          {/* Calibrated Click Markers Overlay */}
          {isCalibrateMode &&
            calibratedPoints.map((pt, idx) => (
              <div
                key={pt.id}
                style={{
                  left: `${parseFloat(pt.u) * 100}%`,
                  top: `${parseFloat(pt.v) * 100}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-40 flex items-center justify-center pointer-events-none"
              >
                <span className="w-5 h-5 rounded-full bg-red-500 border-2 border-white shadow-lg flex items-center justify-center text-[10px] font-bold text-white">
                  {idx + 1}
                </span>
              </div>
            ))}

          {/* Production Hotspot Markers Overlay */}
          {!isCalibrateMode &&
            HOTSPOTS.map((hotspot) => {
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
