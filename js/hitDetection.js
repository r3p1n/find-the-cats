/**
 * Перевіряє, чи потрапив клік (у нормалізованих координатах 0..1) у ще не знайденого кота.
 */
export function findCatAtPoint(normX, normY, cats, foundIds, sceneWidth, sceneHeight) {
  for (const cat of cats) {
    if (foundIds.has(cat.id)) continue;

    // Переводимо нормалізовані координати в пікселі сцени для точного радіусу кола
    const dx = (normX - cat.x) * sceneWidth;
    const dy = (normY - cat.y) * sceneHeight;
    const distance = Math.hypot(dx, dy);

    if (distance <= cat.radius) {
      return cat;
    }
  }
  return null;
}
