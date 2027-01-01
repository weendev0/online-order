import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG, findSetContents } from '../src';

const [set] = DEFAULT_CATALOG.products;
const contentsOf = (description: string, category = set.category) =>
  findSetContents([{ ...set, category, description }]).get(set.id);

describe('findSetContents', () => {
  it.each(['Almond cookies, pineapple tarts and a bag', ' almond cookies,pineapple tarts , and a bag '])(
    'lists the items in "%s"',
    (description) => expect(contentsOf(description)).toEqual(['Almond cookies', 'Pineapple tarts', 'A bag']),
  );

  it('does not split inside a word', () => expect(contentsOf('Brandy candy')).toEqual(['Brandy candy']));

  it('skips a set without a description', () => expect(contentsOf(' ')).toBeUndefined());

  it('skips products that are not sets', () => expect(contentsOf('About 500g', 'Dried meat')).toBeUndefined());

  it('finds the three gift sets in the catalogue', () =>
    expect([...findSetContents(DEFAULT_CATALOG.products).keys()]).toEqual(['set-a', 'set-b', 'set-peace-joy-box']));
});
