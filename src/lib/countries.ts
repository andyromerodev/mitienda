/**
 * Multi-country configuration for stores.
 * Defaults to Peru ("PE") so existing stores keep working unchanged.
 */

export type CountryCode = "PE" | "CU";

export interface CountryConfig {
  code: CountryCode;
  name: string;
  defaultCurrency: string;
  currencies: readonly string[];
  locale: string;
  timeZone: string;
  phonePrefix: string;
  phoneExample: string;
  locationLevels: readonly [string, string] | readonly [string, string, string];
  paymentMethods: readonly string[];
}

export const DEFAULT_COUNTRY: CountryCode = "PE";

export const SUPPORTED_COUNTRIES: Record<CountryCode, CountryConfig> = {
  PE: {
    code: "PE",
    name: "Perú",
    defaultCurrency: "PEN",
    currencies: ["PEN", "USD"],
    locale: "es-PE",
    timeZone: "America/Lima",
    phonePrefix: "51",
    phoneExample: "51987654321",
    locationLevels: ["Departamento", "Provincia", "Distrito"],
    paymentMethods: ["efectivo", "yape", "plin", "tarjeta"],
  },
  CU: {
    code: "CU",
    name: "Cuba",
    defaultCurrency: "CUP",
    currencies: ["CUP", "USD", "MLC", "EUR"],
    locale: "es-CU",
    timeZone: "America/Havana",
    phonePrefix: "53",
    phoneExample: "5351234567",
    locationLevels: ["Provincia", "Municipio"],
    paymentMethods: ["efectivo", "transfermovil", "enzona", "zelle", "tarjeta"],
  },
};

export const COUNTRY_LIST: readonly CountryConfig[] = Object.values(SUPPORTED_COUNTRIES);

export function isValidCountry(code: string | null | undefined): code is CountryCode {
  return !!code && code in SUPPORTED_COUNTRIES;
}

export function getCountryConfig(code?: string | null): CountryConfig {
  return isValidCountry(code) ? SUPPORTED_COUNTRIES[code] : SUPPORTED_COUNTRIES[DEFAULT_COUNTRY];
}

export function isValidCurrencyForCountry(currency: string | null | undefined, countryCode?: string | null): boolean {
  if (!currency) return false;
  return getCountryConfig(countryCode).currencies.includes(currency);
}

/**
 * Formats a monetary value safely, including non-ISO currencies like Cuba's MLC.
 */
export function formatCurrency(
  value: string | number | null | undefined,
  currency = "PEN",
  locale = "es-PE",
): string {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  const amount = Number.isFinite(n) ? n : 0;

  if (currency === "MLC") {
    const formatted = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
    return `${formatted} MLC`;
  }

  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
  } catch {
    const formatted = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
    return `${currency} ${formatted}`;
  }
}
