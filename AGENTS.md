<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Catalog

- Keep product photos bundled in `src/assets` rather than CDN asset pointers: the user's browser has failed to load `/__l5e/assets-v1/` assets on the live site while bundled photos load reliably.
- When a style exists in both the site catalog (`src/lib/shop-data.ts`) and the Wix store, the Wix listing still drives price, sizes and checkout while the site's own photos are shown (`withSitePhotos` in `src/lib/use-products.ts`), because the store can't be edited from this project.
- Resolve local product-page IDs to matching Wix listings by name when available, so existing hero links and bookmarks become orderable without losing bundled photos.
- Save free-jacket size notes through Wix Cart V2's cart.note field after adding the paid jacket, preserving existing buyer notes; hosted checkout does not visibly display this field.
- Group vests in the shared lineup ordering helper, preserving relative order of other products so homepage and related-product carousels agree.
- Apply explicit item placement after vest grouping through `orderLineup`, so new product placement is consistent for local and Wix listings on every carousel.
- Normalize spelled-out Wix size labels when mapping products, retaining variant IDs and inventory so site size buttons resolve to the correct purchasable variants.
- Mark a style sold out with the site catalog's `soldOut` flag (`src/lib/shop-data.ts`), applied by `markSoldOut` in `src/lib/use-products.ts`, so the lineup badge, the product page sizes and the add-to-bag guard all agree instead of the store's stock deciding the label.
- Keep the Wix listing → site product mapping in `src/lib/wix-mapping.ts`, apart from the network calls in `src/lib/wix-products.ts`, so the mapping can be tested directly: bun's `mock.module` leaks across test files in one run, so a test that mocks the client breaks once another file has already loaded the real module.

