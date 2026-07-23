"use client";

import React from "react";
import { User, Laptop, Smartphone, Gamepad2, Lock } from "lucide-react";
import { HOTSPOTS, HotspotConfig } from "./RoomScene";

interface MobileHotspotListProps {
  onSelectHotspot: (hotspot: HotspotConfig) => void;
}

const ICON_MAP = {
  character: User,
  laptop: Laptop,
  phone: Smartphone,
  controllers: Gamepad2,
  drawer: Lock,
};

export function MobileHotspotList({ onSelectHotspot }: MobileHotspotListProps) {
  return (
    <div className="w-full space-y-3 md:hidden">
      <div className="text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider px-1">
        Room Sections
      </div>

      <div className="grid grid-cols-1 gap-3">
        {HOTSPOTS.map((hotspot) => {
          const IconComponent = ICON_MAP[hotspot.id];
          const isVault = hotspot.id === "drawer";

          return (
            <button
              key={hotspot.id}
              onClick={() => onSelectHotspot(hotspot)}
              className="flex items-center justify-between p-4 rounded-xl bg-[#1B2A3D] border border-[#3A4656] hover:border-[#F2B84B] transition-all text-left shadow-lg group active:scale-[0.98]"
            >
              <div className="flex items-center space-x-3.5">
                <div
                  className={`p-2.5 rounded-lg border ${
                    isVault
                      ? "bg-amber-950/40 border-amber-600/40 text-[#F2B84B]"
                      : "bg-[#2B2B2E] border-[#3A4656] text-[#3FD1E0]"
                  }`}
                >
                  <IconComponent className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#EDEAE2]">
                    {hotspot.sectionTitle}
                  </h3>
                  <p className="text-xs text-[#B7B2A6]">
                    Tap to view {hotspot.label.toLowerCase()} details
                  </p>
                </div>
              </div>

              <span className="text-xs font-medium text-[#F2B84B] group-hover:translate-x-0.5 transition-transform">
                Open →
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
