import type { Product } from "./shop-data";

// This Wix site uses Stores Catalog V3, so all reads go through /stores/v3.
export type WixImage = { url?: string } | string | undefined;
export type WixMediaItem = { image?: WixImage };
export type WixChoice = {
  optionChoiceNames?: { optionName?: string; choiceName?: string };
};
export type WixVariant = {
  id: string;
  choices?: WixChoice[];
  inventoryStatus?: { inStock?: boolean };
  price?: { actualPrice?: { amount?: string } };
};
export type WixProductV3 = {
  id: string;
  name: string;
  plainDescription?: string;
  ribbon?: { name?: string };
  actualPriceRange?: { minValue?: { amount?: string } };
  media?: { main?: WixMediaItem; itemsInfo?: { items?: WixMediaItem[] } };
  variantsInfo?: { variants?: WixVariant[] };
};

function imageUrl(img: WixImage): string | undefined {
  if (!img) return undefined;
  return typeof img === "string" ? img : img.url;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "").trim();
}

// Some store listings spell out sizes; the site shows the short labels.
const SIZE_LABELS: Record<string, string> = { small: "S", medium: "M", large: "L" };
const shortSize = (label: string) => SIZE_LABELS[label.trim().toLowerCase()] ?? label;

// Turns a store listing into the site's product shape. Kept apart from the
// network calls so the size labels and stock flags can be tested directly.
export function mapWixProduct(p: WixProductV3): Product {
  const items = p.media?.itemsInfo?.items ?? (p.media?.main ? [p.media.main] : []);
  const images = items.map((i) => imageUrl(i.image)).filter(Boolean) as string[];
  const [image, hoverImage, ...gallery] = images;

  const variants = p.variantsInfo?.variants ?? [];
  const variantIdBySize: Record<string, string> = {};
  const sizes: { label: string; soldOut?: boolean }[] = [];
  for (const v of variants) {
    const size = v.choices?.find((c) => c.optionChoiceNames?.optionName === "Size");
    const name = size?.optionChoiceNames?.choiceName;
    const label = name ? shortSize(name) : undefined;
    if (!label) continue;
    variantIdBySize[label] = v.id;
    sizes.push({ label, soldOut: v.inventoryStatus?.inStock === false });
  }

  const priceStr =
    p.actualPriceRange?.minValue?.amount ?? variants[0]?.price?.actualPrice?.amount ?? "0";

  return {
    id: p.id,
    name: p.name,
    blurb: p.plainDescription ? stripHtml(p.plainDescription) : "",
    price: Number(priceStr) || 0,
    image: image ?? "",
    hoverImage: hoverImage ?? image ?? "",
    images: gallery,
    sizes,
    ...(p.ribbon?.name ? { badge: p.ribbon.name } : {}),
    variantIdBySize,
    manageVariants: variants.length > 1,
  };
}
