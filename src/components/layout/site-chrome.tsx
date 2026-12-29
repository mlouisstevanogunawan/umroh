"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { StoreNotice } from "@/components/shared/store-notice";
import { ChatWidget } from "@/components/shared/chat-widget";

const FULLSCREEN_PREFIXES = ["/dashboard", "/login", "/register", "/reset-password", "/travel/register"];

export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const isFullscreen = FULLSCREEN_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const showChatWidget = pathname.startsWith("/compare") || pathname.startsWith("/packages");

  // Restore saved dark/light theme preference globally
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("umrahqu-theme");
      if (savedTheme === "dark") {
        document.documentElement.classList.add("dark");
      } else if (savedTheme === "light") {
        document.documentElement.classList.remove("dark");
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  if (isFullscreen) {
    return (
      <>
        <StoreNotice />
        {children}
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <StoreNotice />
      <main className="flex-1">{children}</main>
      {showChatWidget && <ChatWidget />}
      <Footer />
    </div>
  );
}
