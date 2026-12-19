/**
 * Formats a numeric PKR value for display across Pakistan storefront & admin.
 * Example: formatCurrency(2500) -> "PKR 2,500"
 */
export function formatCurrency(amount, { decimals = 0 } = {}) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) {
    return 'PKR 0';
  }

  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(numeric);
}
