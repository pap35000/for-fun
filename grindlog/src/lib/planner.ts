/** How many buy-ins a bankroll covers at a given ABI (null when it can't be worked out). */
export function buyInsCovered(bankroll: number, abi: number | null | undefined): number | null {
  if (abi == null || !(abi > 0)) return null;
  return Math.max(0, bankroll) / abi;
}

/** The highest ABI that keeps at least `buyIns` buy-ins in the bankroll. */
export function maxAbiFor(bankroll: number, buyIns: number): number | null {
  if (!(buyIns > 0)) return null;
  return Math.max(0, bankroll) / buyIns;
}
