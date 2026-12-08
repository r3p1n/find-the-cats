export function pickRandomCats(spots, count, jitter = 0.025, now = Date.now(), rng = Math.random) {
  const pool = [...spots];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, Math.min(count, pool.length)).map((spot, index) => {
    const offsetX = (rng() - 0.5) * 2 * jitter;
    const offsetY = (rng() - 0.5) * 2 * jitter;

    return {
      ...spot,
      id: `round-${now}-${index}-${spot.id}`,
      x: Math.min(0.96, Math.max(0.04, Number((spot.x + offsetX).toFixed(4)))),
      y: Math.min(0.95, Math.max(0.06, Number((spot.y + offsetY).toFixed(4))))
    };
  });
}