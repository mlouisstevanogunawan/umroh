"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { PackageDetail } from "@/features/packages/components/package-detail";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function PackagePage() {
  const { id } = useParams<{ id: string }>();
  const { packages, packagesLoading, packagesError } = useStore();
  const pkg = packages.find((item) => item.id === id);

  if (packagesLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="mb-5 h-4 w-56" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <Card className="p-8">
          <h1 className="text-xl font-extrabold">Paket tidak tersedia</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {packagesError || "Paket ini tidak ada atau sudah tidak aktif."}
          </p>
          <Button asChild className="mt-5">
            <Link href="/">Kembali ke Beranda</Link>
          </Button>
        </Card>
      </div>
    );
  }

  return <PackageDetail pkg={pkg} />;
}
