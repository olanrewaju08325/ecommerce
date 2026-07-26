"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";

type Translations = Record<string, string>;

interface TranslationContextType {
  locale: string;
  setLocale: (locale: string) => void;
  t: (key: string, params?: Record<string, string>) => string;
  supportedLocales: string[];
}

const defaultContext: TranslationContextType = {
  locale: "en",
  setLocale: () => {},
  t: (key: string) => key,
  supportedLocales: ["en"],
};

const TranslationContext = createContext<TranslationContextType>(defaultContext);

// Basic static dictionary for demonstration
const dictionaries: Record<string, Translations> = {
  en: {
    "welcome": "Welcome to TradePilot",
    "dashboard": "Dashboard",
    "products": "Products",
    "orders": "Orders",
    "settings": "Settings",
    "search": "Search...",
    "add_to_cart": "Add to Cart",
    "added_to_wishlist": "Added to wishlist",
    "removed_from_wishlist": "Removed from wishlist",
    "wholesale_pricing": "Wholesale Pricing",
    "ai_recommendations": "AI Recommended for You",
    "welcome_to": "Welcome to",
    "shop_now": "Shop Now"
  },
  es: {
    "welcome": "Bienvenido a TradePilot",
    "dashboard": "Tablero",
    "products": "Productos",
    "orders": "Pedidos",
    "settings": "Configuración",
    "search": "Buscar...",
    "add_to_cart": "Añadir al carrito",
    "added_to_wishlist": "Añadido a la lista de deseos",
    "removed_from_wishlist": "Eliminado de la lista de deseos",
    "wholesale_pricing": "Precios al por mayor",
    "ai_recommendations": "Recomendado por IA",
    "welcome_to": "Bienvenido a",
    "shop_now": "Comprar ahora"
  },
  fr: {
    "welcome": "Bienvenue sur TradePilot",
    "dashboard": "Tableau de bord",
    "products": "Produits",
    "orders": "Commandes",
    "settings": "Paramètres",
    "search": "Rechercher...",
    "add_to_cart": "Ajouter au panier",
    "added_to_wishlist": "Ajouté à la liste de souhaits",
    "removed_from_wishlist": "Retiré de la liste de souhaits",
    "wholesale_pricing": "Prix de gros",
    "ai_recommendations": "Recommandé par l'IA",
    "welcome_to": "Bienvenue sur",
    "shop_now": "Acheter maintenant"
  }
};

export const TranslationProvider = ({ children }: { children: React.ReactNode }) => {
  const [locale, setLocale] = useState("en");
  const [supportedLocales, setSupportedLocales] = useState(["en", "es", "fr"]);

  // In a real app, we would load the dictionary from an API based on the locale
  // and load the supported locales from the merchant's advanced settings
  
  useEffect(() => {
    // Attempt to load settings to see which languages are active
    fetchApi("/admin/settings/advanced").then((data) => {
      if (data?.languages && data.languages.length > 0) {
        // Map settings languages "English (EN)" -> "en"
        const mapped = data.languages.map((l: string) => {
          if (l.includes("(ES)")) return "es";
          if (l.includes("(FR)")) return "fr";
          return "en";
        });
        // Filter out duplicates and invalid mappings
        setSupportedLocales(Array.from(new Set(mapped)));
      }
    }).catch(() => {});
  }, []);

  const t = (key: string, params?: Record<string, string>) => {
    let text = dictionaries[locale]?.[key] || dictionaries["en"]?.[key] || key;
    
    if (params) {
      Object.keys(params).forEach(p => {
        text = text.replace(new RegExp(`{{${p}}}`, 'g'), params[p]);
      });
    }
    
    return text;
  };

  return (
    <TranslationContext.Provider value={{ locale, setLocale, t, supportedLocales }}>
      {children}
    </TranslationContext.Provider>
  );
};

export const useTranslation = () => useContext(TranslationContext);
