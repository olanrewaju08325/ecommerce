"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";

type CurrencyContextType = {
  currency: string;
  exchangeRate: number;
  setCurrency: (currency: string) => void;
  formatPrice: (amount: number) => string;
};

const CurrencyContext = createContext<CurrencyContextType>({
  currency: "NGN",
  exchangeRate: 1,
  setCurrency: () => {},
  formatPrice: (amount: number) => `₦${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
});

export const useCurrency = () => useContext(CurrencyContext);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState("NGN");
  const [exchangeRate, setExchangeRate] = useState(1);
  const [rates, setRates] = useState<Record<string, number>>({});

  useEffect(() => {
    // Attempt to load rates and auto-detect currency
    const initCurrency = async () => {
      try {
        const storedCurrency = localStorage.getItem("preferred_currency");
        const res = await fetchApi("/store/exchange-rates");
        if (res && res.rates) {
          setRates(res.rates);
          if (storedCurrency && res.rates[storedCurrency]) {
            setCurrencyState(storedCurrency);
            setExchangeRate(res.rates[storedCurrency]);
          } else if (res.auto_detected_currency && res.rates[res.auto_detected_currency]) {
            setCurrencyState(res.auto_detected_currency);
            setExchangeRate(res.rates[res.auto_detected_currency]);
          }
        }
      } catch (err) {
        console.error("Failed to fetch exchange rates", err);
      }
    };
    initCurrency();
  }, []);

  const setCurrency = (newCurrency: string) => {
    if (rates[newCurrency]) {
      setCurrencyState(newCurrency);
      setExchangeRate(rates[newCurrency]);
      localStorage.setItem("preferred_currency", newCurrency);
    }
  };

  const formatPrice = (amount: number) => {
    const converted = amount * exchangeRate;
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency,
    }).format(converted);
  };

  return (
    <CurrencyContext.Provider value={{ currency, exchangeRate, setCurrency, formatPrice }}>
      {children}
    </CurrencyContext.Provider>
  );
}
