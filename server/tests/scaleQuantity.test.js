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
    expect(scaleQuantity('¾ tsp', 2)).toBe('1 1/2 tsp');
    expect(scaleQuantity('1-2 Tbsp', 2)).toBe('2-4 Tbsp');
  });

  it('scales dual quantities in parentheses including Unicode fractions without mangling text', () => {
    expect(scaleQuantity('78 g (5 tbsp)', 2)).toBe('156 g (10 tbsp)');
    expect(scaleQuantity('8 g (1 tbsp)', 2)).toBe('16 g (2 tbsp)');
    expect(scaleQuantity('4 g (¾ tsp)', 2)).toBe('8 g (1 1/2 tsp)');
    expect(scaleQuantity('1.5 g (⅓ tsp)', 2)).toBe('3 g (2/3 tsp)');
    expect(scaleQuantity('1.5 g (⅓ tsp)', 3)).toBe('4 1/2 g (1 tsp)');
    expect(scaleQuantity('78 g (approx)', 2)).toBe('156 g (approx)');
    expect(scaleQuantity('25 g (1 packed cup)', 2)).toBe('50 g (2 packed cup)');
    expect(scaleQuantity('½–1 tsp', 2)).toBe('1–2 tsp');
    expect(scaleQuantity('¼–½ cup', 2)).toBe('1/2–1 cup');
    expect(scaleQuantity('¼–½ cup', 4)).toBe('1–2 cup');
    expect(scaleQuantity('1½ tbsp', 2)).toBe('3 tbsp');
    expect(scaleQuantity('1½ tbsp', 4)).toBe('6 tbsp');
    expect(scaleQuantity('about ½ cup', 2)).toBe('about 1 cup');
    expect(scaleQuantity('about ½ cup', 4)).toBe('about 2 cup');
    expect(scaleQuantity('for deep frying', 4)).toBe('for deep frying');
    expect(scaleQuantity('to taste', 4)).toBe('to taste');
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
