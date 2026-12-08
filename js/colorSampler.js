function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return [h * 360, s * 100, l * 100];
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = clamp(s, 0, 100) / 100;
  l = clamp(l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let r1 = 0, g1 = 0, b1 = 0;
  if (h < 60) { r1 = c; g1 = x; }
  else if (h < 120) { r1 = x; g1 = c; }
  else if (h < 180) { g1 = c; b1 = x; }
  else if (h < 240) { g1 = x; b1 = c; }
  else if (h < 300) { r1 = x; b1 = c; }
  else { r1 = c; b1 = x; }

  const toHex = (n) =>
    clamp(Math.round((n + m) * 255), 0, 255)
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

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
      const patchRadius = Math.max(5, Math.round(Math.min(width, height) * 0.015));

      const x0 = Math.max(0, centerX - patchRadius);
      const y0 = Math.max(0, centerY - patchRadius);
      const w = Math.min(width - x0, patchRadius * 2 + 1);
      const h = Math.min(height - y0, patchRadius * 2 + 1);

      const { data } = ctx.getImageData(x0, y0, w, h);

      let sumR = 0, sumG = 0, sumB = 0, count = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 16) {
          sumR += data[i];
          sumG += data[i + 1];
          sumB += data[i + 2];
          count++;
        }
      }

      if (count === 0) {
        return { bodyColor: '#7c583a', earColor: '#9c724e', stripeColor: '#543a24' };
      }

      const avgR = sumR / count;
      const avgG = sumG / count;
      const avgB = sumB / count;

      let [hue, sat, light] = rgbToHsl(avgR, avgG, avgB);

      // Якщо ділянка майже безбарвна (насиченість < 12%), беремо теплий тон кімнати
      if (sat < 12) {
        hue = 28;
        sat = 28;
      } else {
        sat = clamp(sat * 1.15, 15, 75);
      }

      const bodyLight = light < 35 ? clamp(light + 9, 10, 85) : clamp(light - 8, 10, 85);
      const stripeLight = light < 35 ? clamp(bodyLight + 10, 12, 90) : clamp(bodyLight - 10, 8, 80);
      const earLight = clamp(bodyLight + 6, 12, 88);

      return {
        bodyColor: hslToHex(hue, sat, bodyLight),
        earColor: hslToHex(hue, sat, earLight),
        stripeColor: hslToHex(hue, sat, stripeLight)
      };
    } catch {
      return { bodyColor: '#7c583a', earColor: '#9c724e', stripeColor: '#543a24' };
    }
  };
}