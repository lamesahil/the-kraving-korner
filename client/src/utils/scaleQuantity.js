const UNICODE_FRACTIONS = {
  '¼': 0.25,
  '½': 0.5,
  '¾': 0.75,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅛': 0.125,
  '⅜': 0.375,
  '⅝': 0.625,
  '⅞': 0.875,
};

const NICE_FRACTIONS = [
  { val: 0.125, text: '1/8' },
  { val: 0.25, text: '1/4' },
  { val: 1 / 3, text: '1/3' },
  { val: 0.375, text: '3/8' },
  { val: 0.5, text: '1/2' },
  { val: 0.625, text: '5/8' },
  { val: 2 / 3, text: '2/3' },
  { val: 0.75, text: '3/4' },
  { val: 0.875, text: '7/8' },
];

function formatNumber(num) {
  if (!Number.isFinite(num) || num <= 0) return String(num);
  const rounded = Math.round(num * 1000) / 1000;
  const whole = Math.floor(rounded);
  const frac = rounded - whole;

  if (frac < 0.02) {
    return String(whole);
  }
  if (frac > 0.98) {
    return String(whole + 1);
  }

  for (const candidate of NICE_FRACTIONS) {
    if (Math.abs(frac - candidate.val) < 0.025) {
      return whole > 0 ? `${whole} ${candidate.text}` : candidate.text;
    }
  }

  // Fallback to clean decimal (max 2 decimals, strip trailing zeroes)
  return Number(rounded.toFixed(2)).toString();
}

function parseLeadingAmount(text) {
  // Handle mixed fraction: e.g. "1 1/2 cups"
  let match = text.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)(.*)$/);
  if (match) {
    const denom = Number(match[3]);
    if (denom > 0) {
      return {
        value: Number(match[1]) + Number(match[2]) / denom,
        rest: match[4],
      };
    }
  }

  // Handle simple fraction: e.g. "1/2 cup" or "3/4 tsp"
  match = text.match(/^(\d+)\s*\/\s*(\d+)(.*)$/);
  if (match) {
    const denom = Number(match[2]);
    if (denom > 0) {
      return {
        value: Number(match[1]) / denom,
        rest: match[3],
      };
    }
  }

  // Handle integer + unicode fraction: e.g. "1½ cups" or "1 ½ cups"
  match = text.match(/^(\d+)\s*([¼½¾⅓⅔⅛⅜⅝⅞])(.*)$/);
  if (match) {
    return {
      value: Number(match[1]) + UNICODE_FRACTIONS[match[2]],
      rest: match[3],
    };
  }

  // Handle standalone unicode fraction: e.g. "½ cup"
  match = text.match(/^([¼½¾⅓⅔⅛⅜⅝⅞])(.*)$/);
  if (match) {
    return {
      value: UNICODE_FRACTIONS[match[1]],
      rest: match[2],
    };
  }

  // Handle decimal or integer: e.g. "200g", "1.5 Tbsp", "2 pints"
  match = text.match(/^(\d+(?:\.\d+)?)(.*)$/);
  if (match) {
    return {
      value: Number(match[1]),
      rest: match[2],
    };
  }

  return null;
}

export function scaleQuantity(rawQuantity, factor = 1) {
  if (rawQuantity === null || rawQuantity === undefined) return '';
  const text = String(rawQuantity).trim();
  if (!text || factor === 1) return text;

  // Support optional qualifier word prefix before a quantity, e.g. "about ½ cup", "approx. 200 g"
  const prefixMatch = text.match(/^((?:about|approx\.?|roughly|around|~)\s+)(.+)$/i);
  if (prefixMatch) {
    const [, prefix, remainder] = prefixMatch;
    const scaledRemainder = scaleQuantity(remainder, factor);
    return scaledRemainder === remainder ? text : `${prefix}${scaledRemainder}`;
  }

  // Handle numeric/fraction ranges including Unicode fractions & en-dashes:
  // e.g. "1-2 Tbsp", "½–1 tsp", "¼–½ cup"
  const rangeSepMatch = text.match(/^(.*?)\s*([-–])\s*(.+)$/);
  if (rangeSepMatch) {
    const [, rawLow, sep, rawHighWithUnit] = rangeSepMatch;
    const lowParsed = parseLeadingAmount(rawLow.trim());
    const highParsed = parseLeadingAmount(rawHighWithUnit.trim());
    if (lowParsed && lowParsed.rest.trim() === '' && highParsed) {
      const low = formatNumber(lowParsed.value * factor);
      const high = formatNumber(highParsed.value * factor);
      return `${low}${sep}${high}${highParsed.rest}`;
    }
  }

  const parsed = parseLeadingAmount(text);
  if (!parsed) {
    // Non-numeric strings like "to taste", "a pinch", "as needed" stay untouched
    return text;
  }

  const scaledValue = parsed.value * factor;
  let rest = parsed.rest;

  // Also scale secondary dual quantities inside parentheses, e.g. "78 g (5 tbsp)", "4 g (¾ tsp)", "1.5 g (⅓ tsp)"
  rest = rest.replace(/\(([^()]+)\)/g, (fullMatch, inner) => {
    const trimmedInner = String(inner || '').trim();
    if (!trimmedInner) return fullMatch;
    const scaledInner = scaleQuantity(trimmedInner, factor);
    return `(${scaledInner})`;
  });

  // Simple singular/plural adjustment for common "serving" label
  if (scaledValue > 1 && /^\s+serving\b/i.test(rest)) {
    rest = rest.replace(/\bserving\b/i, 'servings');
  } else if (scaledValue === 1 && /^\s+servings\b/i.test(rest)) {
    rest = rest.replace(/\bservings\b/i, 'serving');
  }

  return `${formatNumber(scaledValue)}${rest}`;
}
