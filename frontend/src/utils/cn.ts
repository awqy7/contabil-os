export type ClassValue = string | number | null | undefined | false;

/**
 * Combina classes condicionais sem dependências externas.
 */
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}
