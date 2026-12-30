export function RebuildNotice({ feature }: { feature: string }) {
  return (
    <div className="rounded-xl border border-[#3A4656] bg-[#0F1A28] p-5 text-center">
      <p className="text-sm font-bold text-[#EDEAE2]">{feature} is being rebuilt</p>
      <p className="mt-1 text-xs text-[#B7B2A6]">
        It will return with private, per-account storage.
      </p>
    </div>
  );
}
