import { BundlePromotion, Catalog } from './catalog';
import { OrderItem, OrderLine, OrderPricing } from './order';
import { UserError } from './user-error';

export const MAX_QUANTITY = 999;

export function calculateDiscount(lines: readonly OrderLine[], promotion: BundlePromotion): number {
  const { bundleSize, bundlePrice, isRepeatable } = promotion;

  // Dearest packs are bundled first, so the customer always gets the best price.
  const packPrices = lines
    .filter((line) => line.isPromoEligible)
    .flatMap((line) => Array<number>(line.quantity).fill(line.unitPrice))
    .sort((a, b) => b - a);

  const possibleBundles = Math.floor(packPrices.length / bundleSize);
  const bundleCount = isRepeatable ? possibleBundles : Math.min(1, possibleBundles);

  let discount = 0;
  for (let bundle = 0; bundle < bundleCount; bundle++) {
    const normalPrice = sum(packPrices.slice(bundle * bundleSize, (bundle + 1) * bundleSize));
    discount += Math.max(0, normalPrice - bundlePrice);
  }
  return roundToSen(discount);
}

export function calculatePricing(lines: readonly OrderLine[], promotion: BundlePromotion): OrderPricing {
  const subtotal = roundToSen(sum(lines.map(lineSubtotal)));
  const discount = calculateDiscount(lines, promotion);
  return { lines, subtotal, discount, total: roundToSen(subtotal - discount) };
}

/** Items already in the order keep the price the customer agreed to; new items use today's price. */
export function priceItems(
  items: readonly OrderItem[],
  catalog: Catalog,
  existingLines: readonly OrderLine[] = [],
): OrderPricing {
  if (items.length === 0) throw new UserError('Please add at least one item.');
  if (new Set(items.map((item) => item.productId)).size !== items.length) {
    throw new UserError('The same item is listed twice. Please refresh and try again.');
  }

  const lines = items.map(({ productId, quantity }) => {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      throw new UserError(`Quantity must be between 1 and ${MAX_QUANTITY}.`);
    }
    const existingLine = existingLines.find((line) => line.productId === productId);
    return existingLine ? { ...existingLine, quantity } : createLine(productId, quantity, catalog);
  });

  return calculatePricing(lines, catalog.promotion);
}

export function lineSubtotal(line: OrderLine): number {
  return roundToSen(line.unitPrice * line.quantity);
}

export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function roundToSen(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function createLine(productId: string, quantity: number, catalog: Catalog): OrderLine {
  const product = catalog.products.find((candidate) => candidate.id === productId);
  if (!product) throw new UserError('One of the items is no longer sold. Please refresh the app.');
  return {
    productId,
    quantity,
    productName: product.name,
    unit: product.unit,
    unitPrice: product.price,
    isPromoEligible: product.isPromoEligible,
  };
}
