// Memory Game Logic & Swap-on-Mismatch Mechanic
// Per 07-security-and-vault.md: 16 cards (8 pairs), desk-themed icons.
// On mismatch (after ~800ms reveal pause), mismatched cards' underlying images
// are randomly reassigned among all remaining hidden/unmatched cards.

export interface MemoryCard {
  id: string; // Unique card instance ID (0 to 15)
  pairId: string; // Matching identifier (e.g. "book", "lamp")
  isFlipped: boolean;
  isMatched: boolean;
}

export const DESK_ICONS = [
  "Book",
  "Lamp",
  "Pencil",
  "Coffee",
  "Key",
  "Clock",
  "Laptop",
  "Phone",
];

/**
 * Fisher-Yates shuffle array helper
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Generates an initial shuffled 16-card deck (8 pairs)
 */
export function createInitialDeck(): MemoryCard[] {
  const pairs: string[] = [];
  DESK_ICONS.forEach((icon) => {
    pairs.push(icon, icon);
  });

  const shuffledPairs = shuffleArray(pairs);

  return shuffledPairs.map((pairId, index) => ({
    id: `card-${index}`,
    pairId,
    isFlipped: false,
    isMatched: false,
  }));
}

/**
 * Swap-on-mismatch mechanic:
 * Reshuffles pairIds among ALL currently unmatched cards (including the two mismatched ones).
 * Resets isFlipped to false for the two cards after the ~800ms pause.
 */
export function swapMismatchedCards(
  deck: MemoryCard[],
  firstCardId: string,
  secondCardId: string
): MemoryCard[] {
  // Find all cards that are NOT yet matched
  const unmatchedIndices = deck
    .map((card, idx) => (!card.isMatched ? idx : -1))
    .filter((idx) => idx !== -1);

  // Extract current pairIds of unmatched cards
  const unmatchedPairIds = unmatchedIndices.map((idx) => deck[idx].pairId);

  // Reshuffle the pairIds of all unmatched cards
  const reshuffledPairIds = shuffleArray(unmatchedPairIds);

  // Re-assign pairIds to unmatched cards and flip mismatched cards back down
  return deck.map((card, index) => {
    const unmatchedPos = unmatchedIndices.indexOf(index);
    if (unmatchedPos !== -1) {
      const isMismatchedTarget =
        card.id === firstCardId || card.id === secondCardId;

      return {
        ...card,
        pairId: reshuffledPairIds[unmatchedPos],
        isFlipped: isMismatchedTarget ? false : card.isFlipped,
      };
    }
    return card;
  });
}
