import { useMemo, useState } from "react";

import { Plus, Search } from "../../../../../shared/icons";
import type { useInventory } from "../../../hooks/useInventory";
import EmptyState from "../../ui/EmptyState";
import PageBar from "../../ui/PageBar";
import ProductCard from "./components/ProductCard";

interface Props {
  products: ReturnType<typeof useInventory>["products"];
  /** Opens the stock form, for one product when an ID is given. */
  onRecord: (productId?: string) => void;
}

export default function InventoryPage({ products, onRecord }: Props) {
  const [search, setSearch] = useState("");

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => product.label.toLowerCase().includes(query));
  }, [products, search]);

  const most = Math.max(0, ...products.map((product) => product.balance));
  const attention = products.filter((product) => product.status !== "ok").length;

  const addStock = (
    <button
      type="button"
      onClick={() => onRecord()}
      className="btn-primary inline-flex w-full items-center justify-center gap-2.5 rounded-xl px-6 py-3.5 text-[15px] font-bold"
    >
      <Plus size={20} />
      Add stock
    </button>
  );

  return (
    <div className="stagger space-y-6">
      <PageBar
        figure={products.length}
        unit={products.length === 1 ? "product" : "products"}
        detail={
          products.length === 0
            ? "Your products will be listed here."
            : attention === 0
              ? "All of them are well stocked."
              : `${attention} ${attention === 1 ? "needs" : "need"} restocking.`
        }
        action={addStock}
      />

      {products.length === 0 ? (
        <section className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)]">
          <EmptyState icon="PackagePlus" title="No products yet" hint="Add the first one, or scan another phone's QR code." />
        </section>
      ) : (
        <>
          <label className="relative block sm:max-w-sm">
            <span className="sr-only">Search products</span>
            <Search size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products"
              className="field pl-11"
            />
          </label>

          {filteredProducts.length === 0 ? (
            <EmptyState icon="Search" title="No match" hint="Try another product name." />
          ) : (
            <ul className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.productKey}
                  product={product}
                  most={most}
                  onRecord={(item) => onRecord(item.productKey)}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
