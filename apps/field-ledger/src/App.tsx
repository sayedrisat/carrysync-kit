
import { useCallback, useState } from "react";

import { Loader, Sheet, Toast, type ToastMessage } from "../../shared/motion";

import Sidebar, { type AppPage } from "./components/layout/Sidebar";
import Header from "./components/layout/Header";

import DashboardPage from "./components/features/dashboard/DashboardPage";
import InventoryPage from "./components/features/inventory/InventoryPage";
import MovementsPage from "./components/features/movements/MovementsPage";
import HistoryPage from "./components/features/history/HistoryPage";
import SyncPage from "./components/features/qr-sync/SyncPage";

import { useInventory } from "./hooks/useInventory";

import ProductForm, {
  type MovementDraft,
} from "./components/features/inventory/components/ProductForm";

const pageInfo: Record<
  AppPage,
  { title: string; description: string }
> = {
  dashboard: {
    title: "Overview",
    description: "What you have, and what changed.",
  },
  inventory: {
    title: "Inventory",
    description: "Every product on this device.",
  },
  movements: {
    title: "Movements",
    description: "Stock going in and out.",
  },
  history: {
    title: "History",
    description: "Every record, day by day.",
  },
  sync: {
    title: "QR Sync",
    description: "Send and receive records with no network.",
  },
};

function App() {
  const [activePage, setActivePage] =
    useState<AppPage>("dashboard");

  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("fieldledger-theme") === "dark"
  );

  const {
    service,
    products,
    warnings,
    history,
    loading,
    error,
  } = useInventory();

  // The stock form can be opened from any page.
  const [stockForm, setStockForm] = useState<{
    direction: "in" | "out";
    productId?: string;
  } | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const closeStockForm = useCallback(() => setStockForm(null), []);

  // Theme toggle
  const toggleTheme = () => {
    const root = document.documentElement;
    root.classList.add("theme-switching");
    setTimeout(() => root.classList.remove("theme-switching"), 350);

    setDarkMode((previous) => {
      const next = !previous;

      localStorage.setItem(
        "fieldledger-theme",
        next ? "dark" : "light"
      );

      return next;
    });
  };

  // Shared stock movement handler
  const handleRecordMovement = async (draft: MovementDraft) => {
    if (!service) {
      throw new Error(
        "Inventory service is not ready. Please try again."
      );
    }

    const { movement } = await service.recordMovement(draft);

    setStockForm(null);
    setToast({
      id: Date.now(),
      icon: "Check",
      title: `${movement.productLabel}: ${movement.direction === "in" ? "+" : "−"}${movement.quantity}`,
      detail: `${movement.balanceAfter.toLocaleString()} left in stock`,
    });
  };

  const navigate = (page: AppPage) => {
    setActivePage(page);
    window.scrollTo({ top: 0 });
  };

  const { title, description } = pageInfo[activePage];

  return (
    <div className={`app-shell min-h-screen ${darkMode ? "dark" : ""}`}>
      <Sidebar
        activePage={activePage}
        onNavigate={navigate}
      />

      <main className="min-h-screen pb-28 lg:ml-[250px] lg:pb-10">
        <Header
          title={title}
          description={description}
          darkMode={darkMode}
          toggleTheme={toggleTheme}
        />

        <div className="mx-auto w-full max-w-[1400px] px-4 py-5 sm:px-6 sm:py-7 lg:px-10">
          {loading ? (
            <div className="grid min-h-[320px] place-items-center">
              <Loader label="Opening your stock" />
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl bg-[var(--out-soft)] p-5 text-[15px] font-medium text-[var(--out)]"
            >
              {error}
            </div>
          ) : (
            <>
              {activePage === "dashboard" && (
                <DashboardPage
                  products={products}
                  warnings={warnings}
                  history={history}
                  onNavigate={navigate}
                  onAddStock={() => setStockForm({ direction: "in" })}
                  onRemoveStock={() => setStockForm({ direction: "out" })}
                />
              )}

              {activePage === "inventory" && (
                <InventoryPage
                  products={products}
                  onRecord={(productId) =>
                    setStockForm(
                      productId
                        ? { direction: "in", productId }
                        : { direction: "in" }
                    )
                  }
                />
              )}

              {activePage === "movements" && (
                <MovementsPage
                  history={history}
                  onRecord={() => setStockForm({ direction: "in" })}
                />
              )}

              {activePage === "history" && (
                <HistoryPage history={history} />
              )}

              {activePage === "sync" && <SyncPage />}
            </>
          )}
        </div>
      </main>

      {stockForm && (
        <Sheet
          labelledBy="stock-form-title"
          onClose={closeStockForm}
          className="sm:max-w-[460px]"
        >
          {(close) => (
            <>
              <h2 id="stock-form-title" className="mb-5 text-2xl font-extrabold">
                Record movement
              </h2>

              <ProductForm
                products={products}
                initialDirection={stockForm.direction}
                initialProductId={stockForm.productId}
                onSubmit={handleRecordMovement}
                onCancel={close}
              />
            </>
          )}
        </Sheet>
      )}

      {toast && <Toast key={toast.id} toast={toast} onDone={clearToast} />}
    </div>
  );
}

export default App;
