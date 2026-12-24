export interface Box {
  sku: string;
  pieces: number;
  priceVnd: number;
  /** How many of these boxes can be bought. */
  limit: number;
}

interface Plan {
  costVnd: number;
  boxes: number;
  /** Per box, in the order they were given. */
  counts: number[];
}

/**
 * The cheapest boxes that together hold at least `needed` pieces. Of equally
 * expensive ways it takes the one with fewer boxes.
 *
 * A bounded knapsack turned around: `best[n]` is the cheapest way found so far
 * to get n pieces. Greedily taking the box with the lowest price per piece
 * would be wrong, as it may leave far too many over.
 *
 * @returns how many of each box, by SKU, or null when all of them together do
 * not hold enough.
 */
export function cheapestBoxes(
  needed: number,
  boxes: Box[],
): Map<string, number> | null {
  const best: (Plan | null)[] = Array.from({ length: needed + 1 }, () => null);
  best[0] = { costVnd: 0, boxes: 0, counts: boxes.map(() => 0) };

  boxes.forEach((box, index) => {
    const limit = Math.min(box.limit, Math.ceil(needed / box.pieces));
    for (let copy = 0; copy < limit; copy++) {
      // Downwards, so that this copy is not taken twice.
      for (let pieces = needed; pieces > 0; pieces--) {
        const rest = best[Math.max(0, pieces - box.pieces)];
        if (!rest) continue;
        const plan = {
          costVnd: rest.costVnd + box.priceVnd,
          boxes: rest.boxes + 1,
          counts: rest.counts.with(index, rest.counts[index]! + 1),
        };
        if (isBetter(plan, best[pieces] ?? null)) best[pieces] = plan;
      }
    }
  });

  const plan = best[needed];
  if (!plan) return null;
  return new Map(
    boxes
      .map((box, index) => [box.sku, plan.counts[index]!] as const)
      .filter(([, count]) => count > 0),
  );
}

const isBetter = (plan: Plan, other: Plan | null) =>
  !other ||
  plan.costVnd < other.costVnd ||
  (plan.costVnd === other.costVnd && plan.boxes < other.boxes);
