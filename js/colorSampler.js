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

/**
 * Пропорційно змінює яскравість кожного каналу (зберігаючи відтінок кольору).
 */
function scaleChannels(r, g, b, factor) {
  return [r * factor, g * factor, b * factor];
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
      const patchRadius = Math.max(6, Math.round(Math.min(width, height) * 0.02));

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
          bodyColor: '#6b4f3b',
          earColor: '#8c6a52',
          stripeColor: '#4a3527'
        };
      }

      const avgR = sumR / count;
      const avgG = sumG / count;
      const avgB = sumB / count;

      // Якщо пікселі майже сірі (різниця каналів мала), додаємо теплий відтінок кімнати
      const maxCh = Math.max(avgR, avgG, avgB);
      const minCh = Math.min(avgR, avgG, avgB);
      const isNearGray = maxCh - minCh < 10;

      const baseR = isNearGray ? avgR * 1.08 + 10 : avgR;
      const baseG = isNearGray ? avgG * 0.98 + 4 : avgG;
      const baseB = isNearGray ? avgB * 0.88 : avgB;

      const luminance = 0.2126 * baseR + 0.7152 * baseG + 0.0722 * baseB;
      const bodyFactor = luminance < 90 ? 1.22 : luminance > 180 ? 0.84 : 0.92;
      const stripeFactor = luminance < 90 ? 1.42 : 0.72;
      const earFactor = luminance < 90 ? 1.32 : 0.88;

      const [bR, bG, bB] = scaleChannels(baseR, baseG, baseB, bodyFactor);
      const [sR, sG, sB] = scaleChannels(baseR, baseG, baseB, stripeFactor);
      const [eR, eG, eB] = scaleChannels(baseR, baseG, baseB, earFactor);

      return {
        bodyColor: rgbToHex(bR, bG, bB),
        earColor: rgbToHex(eR, eG, eB),
        stripeColor: rgbToHex(sR, sG, sB)
      };
    } catch {
      return {
        bodyColor: '#6b4f3b',
        earColor: '#8c6a52',
        stripeColor: '#4a3527'
      };
    }
  };
}