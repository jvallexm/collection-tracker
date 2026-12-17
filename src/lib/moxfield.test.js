import { makeCard } from '../test/fixtures.js';
import { buildMoxfieldCsv, buildMoxfieldList, parseMoxfieldCsv } from './moxfield.js';

const CARDS = [
  makeCard({ id: 'a', name: 'Zurgo', number: '12' }),
  makeCard({ id: 'b', name: 'Arrow', number: '3' }),
  makeCard({ id: 'c', name: 'Bolt', number: '7' }),
];

const HEADER =
  '"Count","Tradelist Count","Name","Edition","Condition","Language","Foil","Tags","Last Modified","Collector Number","Alter","Proxy","Purchase Price"';

describe('buildMoxfieldCsv', () => {
  test('returns only the header when collection is empty', () => {
    const csv = buildMoxfieldCsv([{ cards: CARDS, collection: {} }]);
    expect(csv).toBe(HEADER);
  });

  test('includes regular card rows sorted alphabetically', () => {
    const csv = buildMoxfieldCsv([{ cards: CARDS, collection: { a: { qty: 1 }, b: { qty: 2 } } }]);
    expect(csv).toBe(
      HEADER +
        '\n' +
        '"2","2","Arrow","ktk","Near Mint","English","","","","3","False","False",""\n' +
        '"1","1","Zurgo","ktk","Near Mint","English","","","","12","False","False",""',
    );
  });

  test('includes foil rows with the foil column set', () => {
    const csv = buildMoxfieldCsv([{ cards: CARDS, collection: { b: { foil: 2 } } }]);
    expect(csv).toBe(
      HEADER +
        '\n' +
        '"2","2","Arrow","ktk","Near Mint","English","foil","","","3","False","False",""',
    );
  });

  test('emits both regular and foil rows for a card with both', () => {
    const csv = buildMoxfieldCsv([{ cards: CARDS, collection: { b: { qty: 3, foil: 1 } } }]);
    expect(csv).toBe(
      HEADER +
        '\n' +
        '"3","3","Arrow","ktk","Near Mint","English","","","","3","False","False",""\n' +
        '"1","1","Arrow","ktk","Near Mint","English","foil","","","3","False","False",""',
    );
  });

  test('merges cards from multiple sets', () => {
    const SET2 = [makeCard({ id: 'd', name: 'Mist', number: '5', set: 'ELD' })];
    const csv = buildMoxfieldCsv([
      { cards: CARDS, collection: { b: { qty: 1 } } },
      { cards: SET2, collection: { d: { qty: 2 } } },
    ]);
    expect(csv).toContain('"1","1","Arrow","ktk","Near Mint","English","","","","3"');
    expect(csv).toContain('"2","2","Mist","eld","Near Mint","English","","","","5"');
  });

  test('includes collector number in each row', () => {
    const cards = [makeCard({ id: 'x', name: 'Sol Ring', number: '263', set: 'CMR' })];
    const csv = buildMoxfieldCsv([{ cards, collection: { x: { qty: 1 } } }]);
    expect(csv).toContain('"1","1","Sol Ring","cmr","Near Mint","English","","","","263","False","False",""');
  });
});

describe('parseMoxfieldCsv', () => {
  test('returns empty array for header-only CSV', () => {
    expect(parseMoxfieldCsv(HEADER)).toEqual([]);
  });

  test('parses a regular non-foil row', () => {
    const csv =
      HEADER +
      '\n"2","2","Arrow","ktk","Near Mint","English","","","","","False","False",""';
    expect(parseMoxfieldCsv(csv)).toEqual([
      { name: 'Arrow', setCode: 'ktk', count: 2, foil: false, collectorNumber: '' },
    ]);
  });

  test('parses a foil row', () => {
    const csv =
      HEADER +
      '\n"1","1","Arrow","ktk","Near Mint","English","foil","","","","False","False",""';
    expect(parseMoxfieldCsv(csv)).toEqual([
      { name: 'Arrow', setCode: 'ktk', count: 1, foil: true, collectorNumber: '' },
    ]);
  });

  test('lowercases the set code', () => {
    const csv =
      HEADER +
      '\n"1","1","Arrow","KTK","Near Mint","English","","","","","False","False",""';
    expect(parseMoxfieldCsv(csv)[0].setCode).toBe('ktk');
  });

  test('parses collector number from row', () => {
    const csv =
      HEADER +
      '\n"1","1","Arrow","ktk","Near Mint","English","","","","3","False","False",""';
    expect(parseMoxfieldCsv(csv)[0].collectorNumber).toBe('3');
  });

  test('parses non-numeric collector numbers', () => {
    const csv =
      HEADER +
      '\n"1","1","Foo","sld","Near Mint","English","foil","","","1492★","False","False",""';
    expect(parseMoxfieldCsv(csv)[0].collectorNumber).toBe('1492★');
  });

  test('parses multiple rows across sets', () => {
    const csv =
      HEADER +
      '\n"2","2","Arrow","ktk","Near Mint","English","","","","","False","False",""' +
      '\n"1","1","Zurgo","eld","Near Mint","English","foil","","","","False","False",""';
    expect(parseMoxfieldCsv(csv)).toEqual([
      { name: 'Arrow', setCode: 'ktk', count: 2, foil: false, collectorNumber: '' },
      { name: 'Zurgo', setCode: 'eld', count: 1, foil: true, collectorNumber: '' },
    ]);
  });

  test('handles card names with commas', () => {
    const csv =
      HEADER +
      '\n"1","1","Foo, Bar","ktk","Near Mint","English","","","","","False","False",""';
    expect(parseMoxfieldCsv(csv)).toEqual([
      { name: 'Foo, Bar', setCode: 'ktk', count: 1, foil: false, collectorNumber: '' },
    ]);
  });

  test('defaults collector number to empty string when column is absent', () => {
    const csv = HEADER + '\n"1","1","Arrow","ktk","Near Mint","English",""';
    expect(parseMoxfieldCsv(csv)[0].collectorNumber).toBe('');
  });

  test('skips non-quoted lines', () => {
    const csv = HEADER + '\nThis is not a valid row';
    expect(parseMoxfieldCsv(csv)).toEqual([]);
  });

  test('skips rows with a zero count', () => {
    const csv =
      HEADER +
      '\n"0","0","Arrow","ktk","Near Mint","English","","","","","False","False",""';
    expect(parseMoxfieldCsv(csv)).toEqual([]);
  });

  test('skips rows with an empty name', () => {
    const csv =
      HEADER + '\n"1","1","","ktk","Near Mint","English","","","","","False","False",""';
    expect(parseMoxfieldCsv(csv)).toEqual([]);
  });

  test('skips rows with an empty set code', () => {
    const csv =
      HEADER + '\n"1","1","Arrow","","Near Mint","English","","","","","False","False",""';
    expect(parseMoxfieldCsv(csv)).toEqual([]);
  });

  test('round-trips with buildMoxfieldCsv', () => {
    const cards = [makeCard({ id: 'a', name: 'Arrow', number: '3' })];
    const csv = buildMoxfieldCsv([{ cards, collection: { a: { qty: 2, foil: 1 } } }]);
    expect(parseMoxfieldCsv(csv)).toEqual([
      { name: 'Arrow', setCode: 'ktk', count: 2, foil: false, collectorNumber: '3' },
      { name: 'Arrow', setCode: 'ktk', count: 1, foil: true, collectorNumber: '3' },
    ]);
  });
});

describe('buildMoxfieldList', () => {
  test('lists owned cards alphabetically in Moxfield format', () => {
    const list = buildMoxfieldList(CARDS, { a: { qty: 1 }, b: { qty: 4 } });
    expect(list).toBe('4 Arrow (KTK) 3\n1 Zurgo (KTK) 12');
  });

  test('emits a foil line suffixed with f for foil copies', () => {
    const list = buildMoxfieldList(CARDS, { b: { foil: 2 } });
    expect(list).toBe('2f Arrow (KTK) 3');
  });

  test('emits both regular and foil lines when a card has both', () => {
    const list = buildMoxfieldList(CARDS, { b: { qty: 3, foil: 1 } });
    expect(list).toBe('3 Arrow (KTK) 3\n1f Arrow (KTK) 3');
  });

  test('is empty when no cards are owned', () => {
    expect(buildMoxfieldList(CARDS, {})).toBe('');
  });
});
