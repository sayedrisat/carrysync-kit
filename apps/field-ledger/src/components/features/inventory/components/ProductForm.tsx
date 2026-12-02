import { useState, type FormEvent } from "react";

import { ArrowDownLeft, ArrowUpRight, Minus, Plus } from "../../../../../../shared/icons";
import { Segmented } from "../../../ui/Segmented";

import { describeError } from "@carrysync/domain";
import type { useInventory } from "../../../../hooks/useInventory";

type Product = ReturnType<typeof useInventory>["products"][number];

export interface MovementDraft {
  productId: string;
  direction: "in" | "out";
  quantity: number;
}

interface Props {
  products: Product[];
  initialDirection: "in" | "out";
  initialProductId?: string | undefined;
  onSubmit: (draft: MovementDraft) => Promise<void>;
  onCancel: () => void;
}

const NEW_PRODUCT = "__new_product__";

export default function ProductForm({
  products,
  initialDirection,
  initialProductId,
  onSubmit,
  onCancel,
}: Props) {
  const [direction, setDirection] = useState<"in" | "out">(
    products.length === 0 ? "in" : initialDirection
  );

  const [selectedProductOverride, setSelectedProductOverride] =
    useState<string | null>(null);

  const selectedProduct =
    selectedProductOverride ??
    initialProductId ??
    products[0]?.productKey ??
    NEW_PRODUCT;

  const [newProductName, setNewProductName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isNewProduct = selectedProduct === NEW_PRODUCT;
  const available = products.find(
    (item) => item.productKey === selectedProduct
  )?.balance;

  const step = (change: number) => {
    const next = (Number(quantity) || 0) + change;
    setQuantity(next < 1 ? "" : String(next));
    setError("");
  };

  const handleDirectionChange = (nextDirection: "in" | "out") => {
    setDirection(nextDirection);
    setError("");

    if (nextDirection === "out" && isNewProduct) {
      setSelectedProductOverride(products[0]?.productKey ?? "");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const productId = isNewProduct
      ? newProductName.trim()
      : products.find(
          (item) => item.productKey === selectedProduct
        )?.label ?? "";

    const amount = Number(quantity);

    if (!productId) {
      setError("Please select or enter a product name.");
      return;
    }

    if (
      !Number.isSafeInteger(amount) ||
      amount < 1 ||
      amount > 1_000_000
    ) {
      setError(
        "Enter a whole-number quantity between 1 and 1,000,000."
      );
      return;
    }

    if (direction === "out") {
      const product = products.find(
        (item) => item.productKey === selectedProduct
      );

      if (!product || product.balance < amount) {
        setError(
          `Only ${product?.balance ?? 0} in stock.`
        );
        return;
      }
    }

    try {
      setSubmitting(true);

      await onSubmit({
        productId,
        direction,
        quantity: amount,
      });
    } catch (err) {
      setError(describeError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Segmented
        label="Movement type"
        value={direction}
        onChange={handleDirectionChange}
        options={[
          { value: "in", label: <><ArrowDownLeft size={15} className="text-[var(--in)]" /> Stock IN</> },
          {
            value: "out",
            label: <><ArrowUpRight size={15} className="text-[var(--out)]" /> Stock OUT</>,
            disabled: products.length === 0,
          },
        ]}
      />

      <div>
        <label htmlFor="inventory-product" className="mb-2 block text-sm font-semibold">
          Select product
        </label>

        <select
          id="inventory-product"
          value={selectedProduct}
          onChange={(event) => setSelectedProductOverride(event.target.value)}
          required
          className="field font-medium"
        >
          {products.map((product) => (
            <option key={product.productKey} value={product.productKey}>
              {product.label} · {product.balance} available
            </option>
          ))}

          {direction === "in" && (
            <option value={NEW_PRODUCT}>+ Add a new product</option>
          )}
        </select>
      </div>

      {isNewProduct && direction === "in" && (
        <div className="swap-in">
          <label htmlFor="new-product-name" className="mb-2 block text-sm font-semibold">
            New product name
          </label>

          <input
            id="new-product-name"
            value={newProductName}
            onChange={(event) => setNewProductName(event.target.value)}
            placeholder="Rice 25kg"
            maxLength={80}
            required
            className="field"
          />
        </div>
      )}

      <div>
        <label htmlFor="movement-quantity" className="mb-2 block text-sm font-semibold">
          Quantity
        </label>

        <div className="grid grid-cols-[56px_1fr_56px] gap-2.5">
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={!quantity}
            aria-label="One less"
            className="btn-quiet grid h-14 place-items-center rounded-xl"
          >
            <Minus size={20} />
          </button>

          <input
            id="movement-quantity"
            type="number"
            inputMode="numeric"
            min="1"
            max="1000000"
            step="1"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            placeholder="0"
            required
            className="field no-spinner h-14 text-center font-module text-3xl font-semibold"
          />

          <button
            type="button"
            onClick={() => step(1)}
            aria-label="One more"
            className="btn-quiet grid h-14 place-items-center rounded-xl"
          >
            <Plus size={20} />
          </button>
        </div>

        {direction === "out" && available !== undefined && (
          <p className="mt-3 text-sm text-[var(--muted)]">
            {Number(quantity) > 0 && Number(quantity) <= available
              ? `${available - Number(quantity)} will be left`
              : `${available} in stock`}
          </p>
        )}
      </div>

      {error && (
        <p
          key={error}
          role="alert"
          className="shake rounded-xl bg-[var(--out-soft)] p-3.5 text-sm font-medium text-[var(--out)]"
        >
          {error}
        </p>
      )}

      <div className="flex gap-3 pb-1 pt-1">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="btn-quiet flex-1 rounded-xl px-4 py-3.5 text-[15px] font-bold"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={
            submitting ||
            (direction === "out" && products.length === 0)
          }
          className="btn-primary flex-[1.6] rounded-xl px-4 py-3.5 text-[15px] font-bold"
        >
          {submitting
            ? "Saving..."
            : `Confirm stock ${direction.toUpperCase()}`}
        </button>
      </div>
    </form>
  );
}
