"use client";

import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { fetchApi } from "@/lib/api";

// 30 minutes in milliseconds
const TIMEOUT_MS = 30 * 60 * 1000; 

export default function SessionWatcher() {
  const router = useRouter();
  const pathname = usePathname();
  const lastActivityRef = useRef<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    lastActivityRef.current = Date.now();
    // Do not run on auth pages
    if (pathname?.startsWith("/admin/login") || pathname?.startsWith("/admin/signup") || pathname?.startsWith("/admin/forgot-password")) {
      return;
    }

    const resetTimer = () => {
      lastActivityRef.current = Date.now();
    };

    const checkInactivity = async () => {
      if (Date.now() - lastActivityRef.current >= TIMEOUT_MS) {
        // User has been inactive for 30 minutes. Auto-logout.
        try {
          await fetchApi("/admin/auth/logout", { method: "POST" });
        } catch {
          // ignore error
        }
        
        router.push("/admin/login?reason=timeout");
      }
    };

    // Listen for user activity
    window.addEventListener("mousemove", resetTimer);
    window.addEventListener("mousedown", resetTimer);
    window.addEventListener("keypress", resetTimer);
    window.addEventListener("touchmove", resetTimer);

    // Check every minute
    timerRef.current = setInterval(checkInactivity, 60 * 1000);

    return () => {
      window.removeEventListener("mousemove", resetTimer);
      window.removeEventListener("mousedown", resetTimer);
      window.removeEventListener("keypress", resetTimer);
      window.removeEventListener("touchmove", resetTimer);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [router, pathname]);

  return null;
}
