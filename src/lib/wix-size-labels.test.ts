// @ts-nocheck -- run with bun test.
import { expect, mock, test } from "bun:test";

mock.module("./wix-client", () => ({
  wixFetch: async () => ({ product: {
    id: "dna", name: "District DNA Hoodie",
    variantsInfo: { variants: ["Medium", "Large", "XL", "2XL", "3XL"].map((name, i) => ({
      id: `size-${i}`,
      choices: [{ optionChoiceNames: { optionName: "Size", choiceName: name } }],
      inventoryStatus: { inStock: false },
    })) },
  } }),
}));
const { fetchWixProduct } = await import("./wix-products");

test("Medium through 3XL map to site labels and the correct store variants", async () => {
  const product = await fetchWixProduct("dna");
  expect(product?.sizes.map(s => s.label)).toEqual(["M", "L", "XL", "2XL", "3XL"]);
  expect(product?.variantIdBySize).toEqual({ M: "size-0", L: "size-1", XL: "size-2", "2XL": "size-3", "3XL": "size-4" });
});

test("Store out-of-stock sizes remain unavailable", async () => {
  const product = await fetchWixProduct("dna");
  expect(product?.sizes.every(s => s.soldOut === true)).toBe(true);
});