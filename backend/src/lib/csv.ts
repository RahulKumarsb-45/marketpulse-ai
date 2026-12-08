const FORMULA_PREFIX_RE = /^[=+@\t\r]/;
const PLAIN_NEGATIVE_NUMBER_RE = /^-\d+(\.\d+)?$/;

/**
 * Neutralize spreadsheet formula injection while preserving plain negative numbers.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const needsFormulaNeutralization =
    FORMULA_PREFIX_RE.test(raw) ||
    (raw.startsWith('-') && !PLAIN_NEGATIVE_NUMBER_RE.test(raw));
  const safe = needsFormulaNeutralization ? `'${raw}` : raw;

  if (safe.includes(',') || safe.includes('"') || safe.includes('\n') || safe.includes('\r')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
