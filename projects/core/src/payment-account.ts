/** Where customers send their payment, such as a DuitNow number. */
export interface PaymentAccount {
  readonly method: string;
  readonly number: string;
  readonly name: string;
}
