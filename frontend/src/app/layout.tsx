import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { TranslationProvider } from "@/components/TranslationProvider";
import { CartProvider } from "@/contexts/CartContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { ToastProvider } from "@/components/ToastProvider";
import { WishlistProvider } from "@/contexts/WishlistContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "TradePilot — Power Your E-commerce Platform",
  description:
    "The API-first, headless e-commerce engine designed for scale. Multi-tenant infrastructure for your next big idea.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} font-sans h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-slate-900">
        <TranslationProvider>
          <ToastProvider>
            <CurrencyProvider>
              <CartProvider>
                <WishlistProvider>
                  {children}
                </WishlistProvider>
              </CartProvider>
            </CurrencyProvider>
          </ToastProvider>
        </TranslationProvider>
      </body>
    </html>
  );
}
