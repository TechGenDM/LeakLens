"use client";

import { createContext, useContext } from "react";
import type { Charge } from "@/lib/charges";

export type Currency = "USD" | "INR";

/** Display rate used by the $ / ₹ toggle (amounts in the data are US dollars). */
export const INR_RATE = 84;

export function formatMoney(usdAmount: number, currency: Currency, decimals = 0): string {
  const val = currency === "INR" ? usdAmount * INR_RATE : usdAmount;
  const sym = currency === "INR" ? "₹" : "$";
  return (
    sym +
    val.toLocaleString(currency === "INR" ? "en-IN" : "en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  );
}

export function formatChargeRate(c: Charge, currency: Currency): string {
  if (c.cadence === "Yearly") return `${formatMoney(c.annual, currency, 2)}/yr`;
  return `${formatMoney(c.monthly, currency, 2)}/mo`;
}

export const CurrencyContext = createContext<Currency>("USD");

/** Returns money formatters bound to the currency picked in the navbar. */
export function useMoney() {
  const currency = useContext(CurrencyContext);
  return {
    currency,
    money: (usd: number, decimals = 0) => formatMoney(usd, currency, decimals),
    rate: (c: Charge) => formatChargeRate(c, currency),
  };
}
