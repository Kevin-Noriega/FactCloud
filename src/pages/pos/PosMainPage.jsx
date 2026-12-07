import React, { useCallback } from "react";
import { PreAccountTabs } from "../../components/pos/layout/PreAccountTabs";
import {
  ProductSearchBar,
  ProductCategoryBar,
  ProductGrid,
} from "../../components/pos/products/ProductGrid";
import { CartSidebar } from "../../components/pos/cart/CartSidebar";
import { ChargeModal } from "../../components/pos/modals/ChargeModal";
import { ClientModal } from "../../components/pos/modals/ClientModal";
import { usePos } from "../../contexts/pos/PosContext";
import {
  usePosProducts,
  usePosCategories,
  useBarcodeScanner,
} from "../../hooks/pos/usePosHooks";
import { posProductsApi } from "../../Service/pos/posApi";

// ─── POS Main Page ────────────────────────────────────────────────────────────

export default function PosMainPage() {
  const { dispatch } = usePos();

  // Productos y categorías reales del usuario autenticado (backend /api/pos/products)
  usePosProducts();
  const { data: categories } = usePosCategories();

  // Barcode scanner support
  const handleBarcodeScan = useCallback(
    async (barcode) => {
      try {
        const product = await posProductsApi.getByBarcode(barcode);
        if (product) {
          dispatch({ type: "ADD_TO_CART", payload: product });
        }
      } catch {
        // Product not found by barcode — show toast in future
        console.warn("Product not found for barcode:", barcode);
      }
    },
    [dispatch],
  );

  useBarcodeScanner(handleBarcodeScan);

  return (
    <div
      style={{
        display: "flex",
        height: "100%",
        overflow: "hidden",
        background: "#fff",
      }}
    >
      {/* Columna izquierda: barra de pre-cuenta + productos.
          La barra Pre-cuenta solo cubre esta columna (como en Siigo);
          el panel derecho arranca desde arriba, alineado con ella. */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          background: "#fff",
        }}
      >
        {/* Pre-account tabs */}
        <PreAccountTabs />

        {/* Search */}
        <ProductSearchBar />

        {/* Category filter (con flechas de desplazamiento) */}
        <ProductCategoryBar categories={categories ?? []} />

        {/* Product grid */}
        <ProductGrid categories={categories ?? []} />
      </div>

      {/* Panel derecho: comprobante, cliente y carrito (altura completa) */}
      <CartSidebar />

      {/* Modales */}
      <ChargeModal />
      <ClientModal />
    </div>
  );
}
