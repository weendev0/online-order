import { Product } from './catalog';

/** The category in the "Items" sheet whose descriptions list what is inside. */
const SET_CATEGORY = 'Gift sets';

/** Product id to the items inside. Holds only the sets. */
export type SetContents = ReadonlyMap<string, readonly string[]>;

export function findSetContents(products: readonly Product[]): SetContents {
  return new Map(products.filter(isSet).map((product) => [product.id, splitList(product.description)]));
}

function isSet({ category, description }: Product): boolean {
  return category === SET_CATEGORY && description.trim() !== '';
}

/** Turns "Cookies, tarts and a bag" into "Cookies", "Tarts" and "A bag". */
function splitList(text: string): string[] {
  return text
    .split(/,|\band\b/i)
    .map((item) => item.trim())
    .filter((item) => item !== '')
    .map((item) => item[0].toUpperCase() + item.slice(1));
}
