import { Minus, Plus } from "../../../../../shared/icons";
import { NightModules, RollingNumber } from "../../../../../shared/motion";
import type { useInventory } from "../../../hooks/useInventory";
import type { AppPage } from "../../layout/Sidebar";

import InventorySummary from "./components/InventorySummary";
import LowStockAlerts from "./components/LowStockAlerts";
import RecentMovements from "./components/RecentMovements";

type InventoryData = ReturnType<typeof useInventory>;

interface Props {
  products: InventoryData["products"];
  warnings: InventoryData["warnings"];
  history: InventoryData["history"];
  onNavigate: (page: AppPage) => void;
  onAddStock: () => void;
  onRemoveStock: () => void;
}

export default function DashboardPage({
  products,
  warnings,
  history,
  onNavigate,
  onAddStock,
  onRemoveStock,
}: Props) {
  const totalUnits = products.reduce(
    (sum, product) => sum + Math.max(0, product.balance),
    0
  );

  const facts = [
    { label: products.length === 1 ? "product" : "products", value: products.length },
    { label: "running low", value: products.filter((product) => product.status === "low").length },
    {
      label: "out of stock",
      value: products.filter((product) => product.status === "out" || product.status === "negative").length,
    },
  ];

  return (
    <div className="stagger space-y-5 sm:space-y-6">
      <section className="night rounded-[26px] p-6 sm:p-8">
        <NightModules />

        <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-module text-[84px] font-semibold leading-[0.85] text-[var(--spark)] sm:text-[112px]">
              <RollingNumber value={totalUnits} />
            </p>
            <p className="mt-3 font-display text-xl font-bold">units on hand</p>

            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1.5 text-[15px]">
              {facts.map((fact) => (
                <li key={fact.label}>
                  <strong className="font-bold tabular-nums">{fact.value}</strong>{" "}
                  <span className="opacity-75">{fact.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onAddStock}
              className="btn-spark inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-3.5 text-[15px] font-bold sm:flex-none sm:px-5"
            >
              <Plus size={20} />
              Add stock
            </button>

            <button
              type="button"
              onClick={onRemoveStock}
              disabled={products.length === 0}
              className="btn-night inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-3.5 text-[15px] font-bold disabled:opacity-40 sm:flex-none sm:px-5"
            >
              <Minus size={20} />
              Remove stock
            </button>
          </div>
        </div>
      </section>

      {warnings.length > 0 && (
        <LowStockAlerts
          warnings={warnings}
          onViewInventory={() => onNavigate("inventory")}
        />
      )}

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.4fr_1fr]">
        <InventorySummary
          products={products}
          onViewAll={() => onNavigate("inventory")}
        />
        <RecentMovements movements={history} />
      </section>
    </div>
  );
}
