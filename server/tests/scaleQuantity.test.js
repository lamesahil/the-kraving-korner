import { describe, expect, it } from 'vitest';
import { scaleQuantity } from '../../client/src/utils/scaleQuantity.js';

describe('scaleQuantity utility', () => {
  it('scales integers, decimals, and attached units', () => {
    expect(scaleQuantity('2 pints', 2)).toBe('4 pints');
    expect(scaleQuantity('200g', 4)).toBe('800g');
    expect(scaleQuantity('1.5 Tbsp', 2)).toBe('3 Tbsp');
    expect(scaleQuantity('1 serving', 2)).toBe('2 servings');
  });

  it('scales simple fractions, mixed numbers, unicode fractions, and ranges', () => {
    expect(scaleQuantity('1/2 cup', 2)).toBe('1 cup');
    expect(scaleQuantity('3/4 cup', 2)).toBe('1 1/2 cup');
    expect(scaleQuantity('1 1/2 cups', 2)).toBe('3 cups');
    expect(scaleQuantity('½ tsp', 4)).toBe('2 tsp');
    expect(scaleQuantity('1-2 Tbsp', 2)).toBe('2-4 Tbsp');
  });

  it('leaves non-numeric quantities untouched', () => {
    expect(scaleQuantity('to taste', 4)).toBe('to taste');
    expect(scaleQuantity('a pinch', 2)).toBe('a pinch');
    expect(scaleQuantity('as needed', 4)).toBe('as needed');
  });

  it('returns original string for 1x', () => {
    expect(scaleQuantity('1/3 cup', 1)).toBe('1/3 cup');
  });
});
