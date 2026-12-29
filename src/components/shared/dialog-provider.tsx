"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type DialogOptions = {
  title: string;
  description?: string;
  content?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: "default" | "destructive" | "emerald" | "gold";
  onConfirm?: () => void | Promise<void>;
};

type DialogContextValue = {
  openDialog: (options: DialogOptions) => void;
  closeDialog: () => void;
};

const DialogContext = createContext<DialogContextValue | null>(null);

export function DialogProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<DialogOptions | null>(null);
  const [busy, setBusy] = useState(false);

  const openDialog = useCallback((next: DialogOptions) => {
    setOptions(next);
  }, []);

  const closeDialog = useCallback(() => {
    if (busy) return;
    setOptions(null);
  }, [busy]);

  const handleConfirm = async () => {
    if (!options?.onConfirm) {
      setOptions(null);
      return;
    }
    setBusy(true);
    try {
      await options.onConfirm();
      setOptions(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <DialogContext.Provider value={{ openDialog, closeDialog }}>
      {children}
      <Dialog open={Boolean(options)} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent>
          {options && (
            <>
              <DialogHeader>
                <DialogTitle>{options.title}</DialogTitle>
                {options.description && <DialogDescription>{options.description}</DialogDescription>}
              </DialogHeader>
              {options.content && <div className="py-1">{options.content}</div>}
              <DialogFooter>
                <Button variant="outline" onClick={closeDialog} disabled={busy}>
                  {options.cancelLabel ?? "Batal"}
                </Button>
                {options.onConfirm && (
                  <Button
                    variant={options.confirmVariant ?? "default"}
                    onClick={handleConfirm}
                    disabled={busy}
                  >
                    {busy ? "Memproses..." : (options.confirmLabel ?? "Konfirmasi")}
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("useDialog harus digunakan di dalam DialogProvider.");
  return ctx;
}
