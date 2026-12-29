"use client";

import { AlertTriangle, X } from "lucide-react";
import { useState } from "react";
import { useStore } from "@/lib/store";

export function StoreNotice() {
  const { syncError } = useStore();
  const [dismissed, setDismissed] = useState("");
  if (!syncError || dismissed === syncError) return null;

  return (
    <div
      role="status"
      className="fixed right-4 bottom-4 z-50 flex max-w-md items-center gap-2.5 rounded-xl border border-[#e8cf86] bg-[#fff7e0] px-4 py-3 text-xs font-medium text-[#6e5006] shadow-lg"
    >
      <AlertTriangle className="size-4 shrink-0" />
      <span className="flex-1">{syncError}</span>
      <button
        aria-label="Tutup pemberitahuan"
        onClick={() => setDismissed(syncError)}
        className="rounded-full p-1 hover:bg-black/5 cursor-pointer"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
