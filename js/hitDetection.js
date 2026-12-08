export function findCatAtPoint(
  normX,
  normY,
  cats,
  foundIds,
  sceneWidth = 1400,
  sceneHeight = 900
) {
  const clickX = normX * sceneWidth;
  const clickY = normY * sceneHeight;

  for (const cat of cats) {
    if (foundIds.has(cat.id)) continue;

    const catX = cat.x * sceneWidth;
    const catY = cat.y * sceneHeight;
    const dx = clickX - catX;
    const dy = clickY - catY;
    const radius = cat.radius ?? 32;

    if (dx * dx + dy * dy <= radius * radius) {
      return cat;
    }
  }

  return null;
}