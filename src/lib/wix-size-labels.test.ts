// @ts-nocheck -- run with bun test.
import { expect, test } from "bun:test";
import { mapWixProduct } from "./wix-mapping";

// A store listing that spells its sizes out and marks every one out of stock.
const listing = {
  id: "dna",
  name: "District DNA Hoodie",
  variantsInfo: {
    variants: ["Medium", "Large", "XL", "2XL", "3XL"].map((name, i) => ({
      id: `size-${i}`,
      choices: [{ optionChoiceNames: { optionName: "Size", choiceName: name } }],
      inventoryStatus: { inStock: false },
    })),
  },
};

test("Medium through 3XL map to site labels and the correct store variants", () => {
  const product = mapWixProduct(listing);
  expect(product.sizes.map((s) => s.label)).toEqual(["M", "L", "XL", "2XL", "3XL"]);
  expect(product.variantIdBySize).toEqual({
    M: "size-0",
    L: "size-1",
    XL: "size-2",
    "2XL": "size-3",
    "3XL": "size-4",
  });
});

test("Store out-of-stock sizes remain unavailable", () => {
  const product = mapWixProduct(listing);
  expect(product.sizes.every((s) => s.soldOut === true)).toBe(true);
});
