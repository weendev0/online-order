import { DeliveryPlan } from './delivery-plan';
import { PaymentAccount } from './payment-account';

export const FULFILMENT_METHODS = ['Pickup', 'Delivery'] as const;
export type FulfilmentMethod = (typeof FULFILMENT_METHODS)[number];

export const ORDER_STATUSES = ['New', 'Preparing', 'Ready', 'Completed', 'Cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderItem {
  readonly productId: string;
  readonly quantity: number;
}

/** Keeps its own copy of name and price, so later price changes never alter past orders. */
export interface OrderLine extends OrderItem {
  readonly productName: string;
  readonly unit: string;
  readonly unitPrice: number;
  readonly isPromoEligible: boolean;
}

export interface OrderPricing {
  readonly lines: readonly OrderLine[];
  readonly subtotal: number;
  readonly discount: number;
  readonly total: number;
}

export interface CustomerDetails {
  readonly name: string;
  readonly phone: string;
  /** Empty for older orders and when the seller removes it. */
  readonly email: string;
  readonly fulfilment: FulfilmentMethod;
  readonly address: string;
  readonly notes: string;
}

export interface Order {
  readonly number: string;
  /** Made by the customer's phone, so sending the same order twice never saves it twice. */
  readonly requestId: string;
  /** ISO time. */
  readonly createdAt: string;
  readonly customer: CustomerDetails;
  readonly pricing: OrderPricing;
  readonly status: OrderStatus;
  readonly isPaid: boolean;
  readonly delivery: DeliveryPlan;
}

export interface PlacedOrder extends Order {
  readonly isEmailSent: boolean;
  readonly paymentAccounts: readonly PaymentAccount[];
}
