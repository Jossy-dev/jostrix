export function formatNumber(value: number) {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatCompactNumber(value: number) {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatDecimal(value: number, fractionDigits = 1) {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

/** Size in MB of the unit an amount reads best in: KB, MB, or GB. */
export function megabyteUnit(value: number) {
  return value < 0.1 ? 1 / 1024 : value < 1024 ? 1 : 1024;
}

/** Formats an amount measured in MB with the unit that reads best. */
export function formatMegabytes(value: number) {
  if (value === 0) {
    return '0 MB';
  }
  const size = megabyteUnit(value);
  const amount = value / size;
  const unit = size < 1 ? 'KB' : size === 1 ? 'MB' : 'GB';
  const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: amount < 100 ? 1 : 0 });
  return `${formatted.format(amount)} ${unit}`;
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: value < 10 ? 2 : 0,
  }).format(value);
}

/** Prices and bills, where every cent counts. */
export function formatExactCurrency(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(typeof value === 'string' ? new Date(value) : value);
}

export function formatShortDate(value: string | Date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value));
}

export function formatTimeLabel(value: string | Date) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(typeof value === 'string' ? new Date(value) : value);
}

export function formatDateTime(value: string | Date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(typeof value === 'string' ? new Date(value) : value);
}

export function formatLatency(value: number | null | undefined) {
  if (!value) {
    return 'n/a';
  }

  if (value < 1) {
    return `${formatDecimal(value * 1000, 0)} µs`;
  }

  return `${formatDecimal(value, value < 10 ? 1 : 0)} ms`;
}

export async function copyTextToClipboard(value: string) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return true;
  }

  if (typeof document === 'undefined') {
    return false;
  }

  const textArea = document.createElement('textarea');
  textArea.value = value;
  textArea.setAttribute('readonly', 'true');
  textArea.style.position = 'absolute';
  textArea.style.left = '-9999px';
  document.body.appendChild(textArea);
  try {
    textArea.select();
    return document.execCommand('copy');
  } finally {
    textArea.remove();
  }
}

export function readCookie(name: string) {
  if (typeof document === 'undefined') {
    return null;
  }

  return document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`))
    ?.split('=')[1] ?? null;
}
