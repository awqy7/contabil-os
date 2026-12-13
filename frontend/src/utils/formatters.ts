export type NumericValue = number | string | null | undefined;

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function toNumber(value: NumericValue): number {
  if (value === null || value === undefined || value === '') return 0;
  const parsed =
    typeof value === 'number'
      ? value
      : Number(String(value).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Formata um valor monetário em Real brasileiro: R$ 10.000,00 */
export function formatBRL(value: NumericValue, fallback = 'R$ 0,00'): string {
  if (value === null || value === undefined || value === '') {
    return fallback;
  }
  return brlFormatter.format(toNumber(value));
}

/** Formata um número com separador brasileiro, sem símbolo de moeda. */
export function formatNumber(value: NumericValue, fallback = '0,00'): string {
  if (value === null || value === undefined || value === '') {
    return fallback;
  }
  return numberFormatter.format(toNumber(value));
}

/** Recebe YYYY-MM-DD (ou ISO) e devolve DD/MM/AAAA. */
export function formatDateBR(value: string | null | undefined): string {
  if (!value) return '—';
  const dateOnly = value.slice(0, 10);
  const [year, month, day] = dateOnly.split('-');
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

export function formatPercent(value: NumericValue, fallback = '0,00%'): string {
  if (value === null || value === undefined || value === '') {
    return fallback;
  }
  return `${numberFormatter.format(toNumber(value))}%`;
}

export function todayISO(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

export function firstDayOfMonthISO(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  return `${today.getFullYear()}-${month}-01`;
}

/** Converte o texto digitado em centavos e devolve o valor decimal canônico. */
export function digitsToDecimal(digits: string): string {
  const onlyDigits = digits.replace(/\D/g, '').slice(0, 14);
  if (!onlyDigits) return '';
  return (Number(onlyDigits) / 100).toFixed(2);
}

/** Normaliza um valor numérico para o formato aceito pelo CurrencyInput. */
export function normalizeDecimal(value: NumericValue): string {
  if (value === null || value === undefined || value === '') return '';
  const numeric = toNumber(value);
  if (numeric === 0 && String(value).trim() === '') return '';
  return numeric.toFixed(2);
}
