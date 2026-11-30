"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { HaneGiderSimpleView } from "@/components/gider/simple/HaneGiderSimpleView";
import { TaksitSimpleView } from "@/components/gider/simple/TaksitSimpleView";
import { KotaSimpleView } from "@/components/gider/simple/KotaSimpleView";
import { PageHeader } from "@/components/ui/PageHeader";
import { WalletIcon } from "@/components/ui/Icons";

type GiderTab = "butce" | "taksit" | "kota";

function GiderContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const tabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<GiderTab>(
    tabParam === "taksit" ? "taksit" : tabParam === "kota" ? "kota" : "butce"
  );

  useEffect(() => {
    if (tabParam === "taksit") {
      setActiveTab("taksit");
    } else if (tabParam === "kota") {
      setActiveTab("kota");
    } else {
      setActiveTab("butce");
    }
  }, [tabParam]);

  const handleTabChange = (newTab: GiderTab) => {
    setActiveTab(newTab);
    if (newTab === "taksit") {
      router.push("/gider?tab=taksit", { scroll: false });
    } else if (newTab === "kota") {
      router.push("/gider?tab=kota", { scroll: false });
    } else {
      router.push("/gider", { scroll: false });
    }
  };

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        badge="Hane Gider"
        icon={<WalletIcon className="h-3.5 w-3.5" />}
        title={
          activeTab === "butce"
            ? "Ev Giderleri & Aylık Bütçe"
            : activeTab === "taksit"
            ? "Kredi Kartı Taksit Takibi"
            : "Aylık Kota & Kategori Takibi"
        }
        subtitle={
          activeTab === "butce"
            ? "Tek ekranda tüm kartlar, harcamalar ve ay sonu mahsuplaşma hesabı."
            : activeTab === "taksit"
            ? "Taksitlerinizi ve kalan vadelerinizi tek bakışta takip edin."
            : "Toplam kotanızı, başlangıç taksitinizi ve kategori harcama limitlerinizi yönetin."
        }
        actions={
          <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto items-center rounded-xl border border-border bg-surface p-1 shadow-xs">
            <button
              type="button"
              onClick={() => handleTabChange("butce")}
              className={`min-w-0 flex items-center justify-center gap-1 sm:gap-2 rounded-lg px-1.5 sm:px-3.5 py-2 text-[11px] sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                activeTab === "butce"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-foreground-secondary hover:text-foreground"
              }`}
            >
              <span className="shrink-0">📊</span>
              <span className="sm:hidden truncate">Aylık Gider</span>
              <span className="hidden sm:inline truncate">Aylık Gider & Mahsuplaşma</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange("taksit")}
              className={`min-w-0 flex items-center justify-center gap-1 sm:gap-2 rounded-lg px-1.5 sm:px-3.5 py-2 text-[11px] sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                activeTab === "taksit"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-foreground-secondary hover:text-foreground"
              }`}
            >
              <span className="shrink-0">💳</span>
              <span className="truncate">Taksitler</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange("kota")}
              className={`min-w-0 flex items-center justify-center gap-1 sm:gap-2 rounded-lg px-1.5 sm:px-3.5 py-2 text-[11px] sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                activeTab === "kota"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-foreground-secondary hover:text-foreground"
              }`}
            >
              <span className="shrink-0">🎯</span>
              <span className="truncate">Kota</span>
            </button>
          </div>
        }
      />

      {activeTab === "butce" ? (
        <HaneGiderSimpleView />
      ) : activeTab === "taksit" ? (
        <TaksitSimpleView />
      ) : (
        <KotaSimpleView />
      )}
    </div>
  );
}

export default function GiderPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface-raised border border-border" />}>
      <GiderContent />
    </Suspense>
  );
}
