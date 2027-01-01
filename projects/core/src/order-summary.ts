import { OrderReceipt } from './order';
import { countsTowardsSales, needsPreparing } from './order-rules';
import { roundToSen, sum } from './pricing';

export interface ProductTotal {
  readonly productId: string;
  readonly productName: string;
  readonly unit: string;
  readonly toPrepare: number;
  readonly totalOrdered: number;
}

export interface OrderSummary {
  readonly orderCount: number;
  readonly totalSales: number;
  readonly unpaidAmount: number;
  readonly products: readonly ProductTotal[];
}

export function summariseOrders(orders: readonly OrderReceipt[]): OrderSummary {
  const validOrders = orders.filter(countsTowardsSales);
  return {
    orderCount: validOrders.length,
    totalSales: totalOf(validOrders),
    unpaidAmount: totalOf(validOrders.filter((order) => !order.isPaid)),
    products: totalProducts(validOrders),
  };
}

function totalOf(orders: readonly OrderReceipt[]): number {
  return roundToSen(sum(orders.map((order) => order.pricing.total)));
}

function totalProducts(orders: readonly OrderReceipt[]): ProductTotal[] {
  const totals = new Map<string, ProductTotal>();

  for (const order of orders) {
    for (const { productId, productName, unit, quantity } of order.pricing.lines) {
      const current = totals.get(productId) ?? { productId, productName, unit, toPrepare: 0, totalOrdered: 0 };
      totals.set(productId, {
        ...current,
        toPrepare: current.toPrepare + (needsPreparing(order) ? quantity : 0),
        totalOrdered: current.totalOrdered + quantity,
      });
    }
  }

  return [...totals.values()].sort((a, b) => b.toPrepare - a.toPrepare || a.productName.localeCompare(b.productName));
}
