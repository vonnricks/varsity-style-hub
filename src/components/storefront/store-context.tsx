import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type Context,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Product } from "@/lib/shop-data";
import {
  addToCart,
  getCheckoutUrl,
  getCurrentCart,
  removeLineItem,
  saveBuyerNote,
  updateLineItemQuantity,
  type WixCartLineItem,
} from "@/lib/wix-cart";

export type CartLine = WixCartLineItem;

type Overlay = "none" | "search" | "cart" | "menu" | "region";

type StoreValue = {
  lines: CartLine[];
  subtotal: number;
  count: number;
  isLoading: boolean;
  addLine: (product: Product, size?: string, buyerNote?: string) => void;
  buyerNote: string | undefined;
  setQty: (lineItemId: string, qty: number) => void;
  checkout: () => void;
  isCheckingOut: boolean;
  overlay: Overlay;
  open: (o: Exclude<Overlay, "none">) => void;
  close: () => void;
};

// Keep a single context instance across hot-module reloads so that a provider
// created by an older module copy is still readable by newer consumers.
const globalStore = globalThis as typeof globalThis & {
  __storefrontStoreContext?: Context<StoreValue | null>;
};
const StoreContext =
  globalStore.__storefrontStoreContext ??
  (globalStore.__storefrontStoreContext = createContext<StoreValue | null>(null));

const CART_QUERY_KEY = ["wix-cart"];

export function StoreProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [overlay, setOverlay] = useState<Overlay>("none");

  const cartQuery = useQuery({
    queryKey: CART_QUERY_KEY,
    queryFn: getCurrentCart,
    staleTime: 10_000,
  });

  const addLineMutation = useMutation({
    mutationFn: ({
      catalogItemId,
      variantId,
      buyerNote,
    }: {
      catalogItemId: string;
      variantId: string | undefined;
      buyerNote: string | undefined;
    }) => addToCart(catalogItemId, variantId, 1).then(async (cart) => {
      if (!buyerNote) return cart;
      try {
        return await saveBuyerNote(cart, buyerNote);
      } catch {
        toast.error("Jacket added, but the free-jacket note wasn't saved. Please add it in Wix checkout.");
        return cart;
      }
    }),
    onSuccess: (cart) => {
      queryClient.setQueryData(CART_QUERY_KEY, cart);
      setOverlay("cart");
    },
    onError: () => toast.error("Couldn't add the jacket. Please try again."),
  });

  const setQtyMutation = useMutation({
    mutationFn: ({ lineItemId, qty }: { lineItemId: string; qty: number }) =>
      qty > 0 ? updateLineItemQuantity(lineItemId, qty) : removeLineItem(lineItemId),
    onSuccess: (cart) => {
      queryClient.setQueryData(CART_QUERY_KEY, cart);
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const cartId = cartQuery.data?.id;
      if (!cartId) throw new Error("Your cart is empty");
      return getCheckoutUrl(cartId);
    },
    onSuccess: (url) => {
      window.location.href = url;
    },
  });

  const addLine = useCallback(
    (product: Product, size?: string, buyerNote?: string) => {
      // Styles kept in this site's own catalog aren't in the Wix store yet, so
      // they can't be added to the Wix cart.
      if (product.local) {
        toast(`${product.name} isn't available to order yet. Check back soon.`);
        return;
      }
      // A style the site labels sold out can't be ordered, even though the
      // store listing still carries its variants.
      if (product.sizes.length > 0 && product.sizes.every((s) => s.soldOut)) {
        toast(`${product.name} is sold out. Check back soon.`);
        return;
      }
      const resolvedSize =
        size ?? product.sizes.find((s) => !s.soldOut)?.label ?? product.sizes[0]?.label;
      const variantId = resolvedSize ? product.variantIdBySize?.[resolvedSize] : undefined;
      // The site may show a size the store listing has no variant for yet.
      // Say so instead of putting a line in the cart that can't be checked out.
      if (
        resolvedSize &&
        product.variantIdBySize &&
        Object.keys(product.variantIdBySize).length > 0 &&
        !variantId
      ) {
        toast(`${resolvedSize} isn't available to order yet. Check back soon.`);
        return;
      }
      addLineMutation.mutate({ catalogItemId: product.id, variantId, buyerNote });
    },
    [addLineMutation],
  );

  const setQty = useCallback(
    (lineItemId: string, qty: number) => {
      setQtyMutation.mutate({ lineItemId, qty });
    },
    [setQtyMutation],
  );

  const lines = cartQuery.data?.lineItems ?? [];

  const value = useMemo<StoreValue>(
    () => ({
      lines,
      buyerNote: cartQuery.data?.note,
      subtotal: cartQuery.data?.subtotal ?? 0,
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      isLoading: cartQuery.isLoading,
      addLine,
      setQty,
      checkout: () => checkoutMutation.mutate(),
      isCheckingOut: checkoutMutation.isPending,
      overlay,
      open: (o) => setOverlay(o),
      close: () => setOverlay("none"),
    }),
    [lines, cartQuery.data?.subtotal, cartQuery.data?.note, cartQuery.isLoading, addLine, setQty, checkoutMutation, overlay],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
