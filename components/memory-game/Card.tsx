"use client";

import React from "react";
import {
  Book,
  Lamp,
  Pencil,
  Coffee,
  Key,
  Clock,
  Laptop,
  Smartphone,
  HelpCircle,
} from "lucide-react";
import { MemoryCard } from "@/lib/memoryGameLogic";

interface CardProps {
  card: MemoryCard;
  onClick: (card: MemoryCard) => void;
  disabled?: boolean;
}

const ICON_COMPONENTS: Record<string, React.ComponentType<{ className?: string }>> = {
  Book,
  Lamp,
  Pencil,
  Coffee,
  Key,
  Clock,
  Laptop,
  Phone: Smartphone,
};

export function Card({ card, onClick, disabled }: CardProps) {
  const IconComponent = ICON_COMPONENTS[card.pairId] || HelpCircle;

  return (
    <button
      type="button"
      onClick={() => !disabled && !card.isFlipped && !card.isMatched && onClick(card)}
      disabled={disabled || card.isFlipped || card.isMatched}
      aria-label={
        card.isFlipped
          ? `Card showing ${card.pairId}`
          : card.isMatched
          ? `Matched ${card.pairId}`
          : "Face-down memory card"
      }
      className={`relative w-full aspect-square min-h-[64px] sm:min-h-[88px] rounded-xl sm:rounded-2xl transition-all duration-300 transform ${
        card.isMatched ? "opacity-0 scale-90 pointer-events-none" : "hover:scale-[1.03] active:scale-95"
      } focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50`}
    >
      <div
        className={`w-full h-full rounded-xl sm:rounded-2xl border transition-all duration-300 flex items-center justify-center shadow-lg ${
          card.isFlipped
            ? "bg-[#1B2A3D] border-[#3FD1E0] text-[#3FD1E0]"
            : "bg-[#2B2B2E] hover:bg-[#3A4656] border-[#3A4656] text-[#B7B2A6]"
        }`}
      >
        {card.isFlipped ? (
          <IconComponent className="w-7 h-7 sm:w-10 sm:h-10 animate-in zoom-in-50 duration-200" />
        ) : (
          <span className="text-xl sm:text-2xl font-bold opacity-30 select-none text-[#F2B84B]">
            ?
          </span>
        )}
      </div>
    </button>
  );
}
