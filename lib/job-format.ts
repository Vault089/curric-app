export function formatJobType(type: string): string {
  return type
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('-');
}

export function formatSalary(
  min: number | null,
  max: number | null,
  currency: string | null
): string {
  const code = currency || 'USD';
  const amount = (value: number) =>
    code === 'USD' ? `$${value.toLocaleString('en-US')}` : value.toLocaleString('en-US');

  if (min && max) return `${amount(min)} - ${amount(max)} ${code}`;
  if (min) return `From ${amount(min)} ${code}`;
  if (max) return `Up to ${amount(max)} ${code}`;
  return 'Not stated';
}
