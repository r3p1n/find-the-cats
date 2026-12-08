function clampByte(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function rgbToHex(r, g, b) {
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function shiftRgb(r, g, b, delta) {
  return [r + delta, g + delta, b + delta];
}

/**
 * Створює семплер кольору для завантаженого <img> елемента.
 */
export function createBackgroundColorSampler(imgElement) {
  const width = imgElement.naturalWidth || imgElement.width || 1400;
  const height = imgElement.naturalHeight || imgElement.height || 900;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(imgElement, 0, 0, width, height);

  return function sampleCamouflagePalette(normX, normY) {
    try {
      const centerX = Math.floor(normX * width);
      const centerY = Math.floor(normY * height);
      const patchRadius = Math.max(4, Math.round(Math.min(width, height) * 0.015));

      const x0 = Math.max(0, centerX - patchRadius);
      const y0 = Math.max(0, centerY - patchRadius);
      const w = Math.min(width - x0, patchRadius * 2 + 1);
      const h = Math.min(height - y0, patchRadius * 2 + 1);

      const { data } = ctx.getImageData(x0, y0, w, h);

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let count = 0;

      for (let i = 0; i < data.length; i += 4) {
        const alpha = data[i + 3];
        if (alpha > 16) {
          sumR += data[i];
          sumG += data[i + 1];
          sumB += data[i + 2];
          count++;
        }
      }

      if (count === 0) {
        return {
          bodyColor: '#4a5568',
          earColor: '#718096',
          stripeColor: '#2d3748'
        };
      }

      const avgR = sumR / count;
      const avgG = sumG / count;
      const avgB = sumB / count;

      // Оцінюємо яскравість ділянки: темний фон трохи висвітлюємо, світлий — затемнюємо
      const luminance = 0.2126 * avgR + 0.7152 * avgG + 0.0722 * avgB;
      const bodyDelta = luminance < 90 ? 18 : luminance > 180 ? -22 : -10;
      const stripeDelta = luminance < 90 ? 34 : -36;
      const earDelta = luminance < 90 ? 28 : -16;

      const [bR, bG, bB] = shiftRgb(avgR, avgG, avgB, bodyDelta);
      const [sR, sG, sB] = shiftRgb(avgR, avgG, avgB, stripeDelta);
      const [eR, eG, eB] = shiftRgb(avgR, avgG, avgB, earDelta);

      return {
        bodyColor: rgbToHex(bR, bG, bB),
        earColor: rgbToHex(eR, eG, eB),
        stripeColor: rgbToHex(sR, sG, sB)
      };
    } catch {
      // Фолбек, якщо canvas заблоковано політикою безпеки
      return {
        bodyColor: '#4a5568',
        earColor: '#718096',
        stripeColor: '#2d3748'
      };
    }
  };
}