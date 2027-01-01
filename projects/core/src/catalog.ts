export interface Product {
  readonly id: string;
  readonly category: string;
  readonly name: string;
  readonly chineseName: string;
  readonly description: string;
  readonly unit: string;
  readonly price: number;
  readonly isPromoEligible: boolean;
  /** Path inside the customer app, or empty when there is no photo. */
  readonly imageUrl: string;
}

/** "Any N marked packs for a fixed price." */
export interface BundlePromotion {
  readonly bundleSize: number;
  readonly bundlePrice: number;
  /** True: 6 packs count as two bundles. False: only one bundle per order. */
  readonly isRepeatable: boolean;
}

export interface Catalog {
  readonly products: readonly Product[];
  readonly promotion: BundlePromotion;
}

/** What the customer app needs to open: the items, the promotion and how long orders stay open. */
export interface Shop extends Catalog {
  /** Such as 2027-02-05. Empty when there is no last date. */
  readonly lastOrderDate: string;
}
