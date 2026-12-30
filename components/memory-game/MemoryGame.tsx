"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  createInitialDeck,
  swapMismatchedCards,
  MemoryCard,
} from "@/lib/memoryGameLogic";
import { Card } from "./Card";

export function MemoryGame() {
  const router = useRouter();
  const [deck, setDeck] = useState<MemoryCard[]>([]);
  const [flippedCards, setFlippedCards] = useState<MemoryCard[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // The random deck must wait until after hydration so the server and client markup match.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDeck(createInitialDeck()));
    return () => cancelAnimationFrame(frame);
  }, []);

  const handleCardClick = (clickedCard: MemoryCard) => {
    if (isProcessing || clickedCard.isFlipped || clickedCard.isMatched) {
      return;
    }

    // Flip the clicked card
    const updatedDeck = deck.map((c) =>
      c.id === clickedCard.id ? { ...c, isFlipped: true } : c
    );
    setDeck(updatedDeck);

    const newFlipped = [...flippedCards, clickedCard];
    setFlippedCards(newFlipped);

    // When 2 cards are flipped, evaluate match vs. mismatch
    if (newFlipped.length === 2) {
      setIsProcessing(true);

      const [first, second] = newFlipped;

      if (first.pairId === second.pairId) {
        // MATCH: Mark both cards as matched
        setTimeout(() => {
          setDeck((prevDeck) => {
            const nextDeck = prevDeck.map((c) =>
              c.id === first.id || c.id === second.id
                ? { ...c, isMatched: true }
                : c
            );

            // Check win condition: all cards matched
            if (nextDeck.every((c) => c.isMatched)) {
              setTimeout(() => {
                router.push("/sign-in");
              }, 400);
            }

            return nextDeck;
          });

          setFlippedCards([]);
          setIsProcessing(false);
        }, 500);
      } else {
        // MISMATCH: ~800ms reveal pause, then flip back & randomly swap icon assignments
        timerRef.current = setTimeout(() => {
          setDeck((prevDeck) =>
            swapMismatchedCards(prevDeck, first.id, second.id)
          );
          setFlippedCards([]);
          setIsProcessing(false);
        }, 800);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (deck.length === 0) return null;

  return (
    <div className="w-full max-w-md mx-auto p-3 sm:p-4 bg-[#1B2A3D]/70 border border-[#3A4656] rounded-2xl shadow-2xl backdrop-blur-md">
      {/* 4x4 Responsive Card Grid */}
      <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5">
        {deck.map((card) => (
          <Card
            key={card.id}
            card={card}
            onClick={handleCardClick}
            disabled={isProcessing}
          />
        ))}
      </div>
    </div>
  );
}
