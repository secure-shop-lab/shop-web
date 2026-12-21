const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });

// Amounts arrive from the API as integer pence.
export function formatGbp(pence: number): string {
  return gbp.format(pence / 100);
}
