// Reduz a imagem para caber no armazenamento local. Retorna um data URL JPEG.
export function shrinkImage(file, max = 480, quality = 0.5) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve('');
    img.src = url;
  });
}

export const safeImg = (s) => (/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(s || '') ? s : '');
