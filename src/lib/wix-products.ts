import { wixFetch } from "./wix-client";
import type { Product } from "./shop-data";
import { mapWixProduct, type WixProductV3 } from "./wix-mapping";

const FIELDS = ["PLAIN_DESCRIPTION", "MEDIA_ITEMS_INFO", "VARIANT_OPTION_CHOICE_NAMES", "CURRENCY"];

export async function fetchWixProduct(id: string): Promise<Product | null> {
  const qs = FIELDS.map((f) => `fields=${f}`).join("&");
  const data = await wixFetch<{ product: WixProductV3 }>(
    `https://www.wixapis.com/stores/v3/products/${id}?${qs}`,
    { method: "GET" },
    { allow404: true },
  );
  return data?.product ? mapWixProduct(data.product) : null;
}

export async function fetchWixProducts(): Promise<Product[]> {
  const data = await wixFetch<{ products: WixProductV3[] }>(
    "https://www.wixapis.com/stores/v3/products/query",
    {
      method: "POST",
      body: JSON.stringify({ query: { cursorPaging: { limit: 100 } }, fields: FIELDS }),
    },
  );
  const list = data?.products ?? [];
  // Query results may omit variant details, so load each product fully.
  const full = await Promise.all(list.map((p) => fetchWixProduct(p.id).catch(() => null)));
  return full.map((p, i) => p ?? mapWixProduct(list[i]!));
}
