export function getPriceOrRandom(id, price, min = 200, max = 1500) {
  const numericPrice = Number(price);
  if (Number.isFinite(numericPrice) && numericPrice > 0) {
    return Math.round(numericPrice);
  }

  const safeId = String(id || "");
  let hash = 0;
  for (let i = 0; i < safeId.length; i += 1) {
    hash = (hash * 31 + safeId.charCodeAt(i)) | 0;
  }

  const range = Math.max(1, max - min + 1);
  const value = Math.abs(hash) % range;
  return min + value;
}
