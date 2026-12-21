export function variantColorKey(variant: {
  colorName?: string | null;
  colorHex?: string | null;
  images?: readonly { imageUrl?: string | null; url?: string | null }[];
}) {
  const urls = (variant.images || []).map(image => image.imageUrl || image.url).filter(Boolean);
  return JSON.stringify([variant.colorName?.trim() || "", variant.colorHex?.toLowerCase() || "", [...new Set(urls)].sort()]);
}
