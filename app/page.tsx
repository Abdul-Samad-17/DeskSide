import { MemoryGame } from "@/components/memory-game/MemoryGame";
import { HiddenBypass } from "@/components/memory-game/HiddenBypass";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#0F1A28] text-[#EDEAE2] flex flex-col items-center justify-between p-4 sm:p-6 font-sans">
      {/* Header with Hidden Bypass Dot embedded in title text */}
      <header className="w-full max-w-md mx-auto text-center pt-4 pb-2">
        <h1 className="text-xl sm:text-2xl font-bold tracking-wider text-[#EDEAE2]">
          DeskSide
          <HiddenBypass />
          Memory Challenge
        </h1>
        <p className="text-xs sm:text-sm text-[#B7B2A6] mt-1">
          Match all pairs of desk items to unlock entry.
        </p>
      </header>

      {/* Main Memory Matching Game */}
      <main className="w-full flex-1 flex items-center justify-center my-4">
        <MemoryGame />
      </main>

      {/* Minimal Footer */}
      <footer className="w-full text-center text-xs text-[#B7B2A6]/60 pb-2 select-none">
        DeskSide &copy; 2026 — Study Room Vault
      </footer>
    </div>
  );
}
