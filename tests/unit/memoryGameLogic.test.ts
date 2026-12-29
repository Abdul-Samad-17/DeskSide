import { describe, expect, it } from "vitest";
import {
  createInitialDeck,
  DESK_ICONS,
  swapMismatchedCards,
  type MemoryCard,
} from "../../lib/memoryGameLogic";

describe("memory game logic", () => {
  it("creates two cards for each icon with unique ids", () => {
    const deck = createInitialDeck();
    const counts = new Map<string, number>();

    for (const card of deck) {
      counts.set(card.pairId, (counts.get(card.pairId) ?? 0) + 1);
    }

    expect(deck).toHaveLength(DESK_ICONS.length * 2);
    expect(new Set(deck.map((card) => card.id)).size).toBe(deck.length);
    expect([...counts.keys()].sort()).toEqual([...DESK_ICONS].sort());
    expect([...counts.values()]).toEqual(Array(DESK_ICONS.length).fill(2));
    expect(deck.every((card) => !card.isFlipped && !card.isMatched)).toBe(true);
  });

  it("reshuffles unmatched pairs and flips only the mismatched cards back down", () => {
    const deck: MemoryCard[] = [
      { id: "first", pairId: "Book", isFlipped: true, isMatched: false },
      { id: "second", pairId: "Lamp", isFlipped: true, isMatched: false },
      { id: "third", pairId: "Book", isFlipped: true, isMatched: false },
      { id: "fourth", pairId: "Lamp", isFlipped: false, isMatched: false },
      { id: "matched", pairId: "Key", isFlipped: true, isMatched: true },
    ];

    const updated = swapMismatchedCards(deck, "first", "second");
    const beforePairs = deck
      .filter((card) => !card.isMatched)
      .map((card) => card.pairId)
      .sort();
    const afterPairs = updated
      .filter((card) => !card.isMatched)
      .map((card) => card.pairId)
      .sort();

    expect(afterPairs).toEqual(beforePairs);
    expect(updated[0].isFlipped).toBe(false);
    expect(updated[1].isFlipped).toBe(false);
    expect(updated[2].isFlipped).toBe(true);
    expect(updated[4]).toEqual(deck[4]);
    expect(deck[0].isFlipped).toBe(true);
  });
});
