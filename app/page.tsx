import { MemoryGame } from "@/components/memory-game/MemoryGame";
import { GateScreenWrapper } from "@/components/auth/GateScreenWrapper";

export default function Home() {
  return (
    <GateScreenWrapper badgeText="Memory Challenge">
      <div className="w-full max-w-md mx-auto space-y-4 text-center my-auto">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-[#EDEAE2]">
            Study Room Challenge
          </h2>
          <p className="text-xs sm:text-sm text-[#B7B2A6]">
            Match all pairs of desk items to unlock entry.
          </p>
        </div>

        <MemoryGame />
      </div>
    </GateScreenWrapper>
  );
}
