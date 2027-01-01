import { Order } from './order';

/** Finds an order by email, phone number, name or order number. Part of any of them is enough. */
export function matchesSearch({ number, customer }: Order, searchText: string): boolean {
  const text = searchText.trim().toLowerCase();
  const { name, phone, email } = customer;
  if ([number, name, phone, email].some((value) => value.toLowerCase().includes(text))) return true;

  // The same number can be written as 012-345 6789, 0123456789 or +60 12-345 6789.
  const isPhoneSearch = /^[\d+\- ]*\d[\d+\- ]*$/.test(text);
  return isPhoneSearch && toLocalDigits(phone).includes(toLocalDigits(text));
}

function toLocalDigits(phone: string): string {
  return phone.replace(/\D/g, '').replace(/^60/, '0');
}
