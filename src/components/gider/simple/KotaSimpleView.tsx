"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import type {
  KotaDepoVerisi,
  KotaDonemVerisi,
  KotaHarcama,
  KotaKategori,
} from "@/domain/kotaTypes";
import {
  aktifDonemAnahtari,
  clampYenilemeGunu,
  donemKaydir,
  donemTarihAraligiEtiketi,
  getKotaDepo,
  getOrCreateKotaDonem,
  kotaAyarlariniGuncelle,
  KOTA_UPDATED_EVENT,
  saveKotaDepo,
} from "@/storage/kotaStorage";
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  EditIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/ui/Icons";

const para = (n: number) =>
  new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 2,
  }).format(n);

const sayiInputMetni = (n: number) => (n > 0 ? String(n) : "");

function bugununTarihiISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function KotaSimpleView() {
  const [depo, setDepo] = useState<KotaDepoVerisi>({ yenilemeGunu: 1, donemler: {} });
  const [seciliDonemAnahtari, setSeciliDonemAnahtari] = useState<string>("");
  const [isLoaded, setIsLoaded] = useState(false);

  // Kota & Başlangıç taksiti düzenleme formu
  const [kotaInput, setKotaInput] = useState("");
  const [taksitInput, setTaksitInput] = useState("");
  const [quotaError, setQuotaError] = useState<string | null>(null);

  // Yeni Kategori Formu
  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false);
  const [yeniKatAd, setYeniKatAd] = useState("");
  const [yeniKatLimit, setYeniKatLimit] = useState("");
  const [katError, setKatError] = useState<string | null>(null);

  // Kategori Düzenleme
  const [editingKatId, setEditingKatId] = useState<string | null>(null);
  const [editKatAd, setEditKatAd] = useState("");
  const [editKatLimit, setEditKatLimit] = useState("");
  const [editKatError, setEditKatError] = useState<string | null>(null);
  const [confirmDeleteKatId, setConfirmDeleteKatId] = useState<string | null>(null);

  // Hızlı Harcama Ekleme (Üst Bar)
  const [harcamaKatId, setHarcamaKatId] = useState("");
  const [harcamaAciklama, setHarcamaAciklama] = useState("");
  const [harcamaTutar, setHarcamaTutar] = useState("");
  const [harcamaKartAdi, setHarcamaKartAdi] = useState("");
  const [harcamaError, setHarcamaError] = useState<string | null>(null);

  // Kart İçi Harcama Ekleme
  const [inlineKatId, setInlineKatId] = useState<string | null>(null);
  const [inlineAciklama, setInlineAciklama] = useState("");
  const [inlineTutar, setInlineTutar] = useState("");
  const [inlineKartAdi, setInlineKartAdi] = useState("");

  // Toast
  const [toastMesaj, setToastMesaj] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((mesaj: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMesaj(mesaj);
    toastTimerRef.current = setTimeout(() => {
      setToastMesaj(null);
    }, 3500);
  }, []);

  useEffect(() => {
    const initial = getKotaDepo();
    const initialAnahtar = aktifDonemAnahtari(initial.yenilemeGunu);
    setDepo(initial);
    setSeciliDonemAnahtari(initialAnahtar);
    setIsLoaded(true);

    const handleSync = () => {
      setDepo(getKotaDepo());
    };
    window.addEventListener(KOTA_UPDATED_EVENT, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(KOTA_UPDATED_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const donem: KotaDonemVerisi = useMemo(() => {
    if (!seciliDonemAnahtari) {
      return {
        donemAnahtari: "",
        toplamKota: 0,
        baslangicTaksiti: 0,
        kategoriler: [],
        harcamalar: [],
      };
    }
    return getOrCreateKotaDonem(depo, seciliDonemAnahtari);
  }, [depo, seciliDonemAnahtari]);

  // Seçili dönem değiştiğinde üst input'ları senkronize et
  useEffect(() => {
    if (!isLoaded) return;
    setKotaInput(sayiInputMetni(donem.toplamKota));
    setTaksitInput(sayiInputMetni(donem.baslangicTaksiti));
    setQuotaError(null);
    setKatError(null);
    setEditingKatId(null);
    setConfirmDeleteKatId(null);
  }, [isLoaded, seciliDonemAnahtari, donem.toplamKota, donem.baslangicTaksiti]);

  // Harcama kategorisi seçicisini güncel tut
  useEffect(() => {
    if (donem.kategoriler.length === 0) {
      setHarcamaKatId("");
      return;
    }
    if (!donem.kategoriler.some((k) => k.id === harcamaKatId)) {
      setHarcamaKatId(donem.kategoriler[0].id);
    }
  }, [donem.kategoriler, harcamaKatId]);

  const guncelAktifAnahtar = useMemo(
    () => (isLoaded ? aktifDonemAnahtari(depo.yenilemeGunu) : ""),
    [isLoaded, depo.yenilemeGunu]
  );

  const persistDonem = useCallback(
    (guncelDonem: KotaDonemVerisi) => {
      const next: KotaDepoVerisi = {
        ...depo,
        donemler: {
          ...depo.donemler,
          [guncelDonem.donemAnahtari]: guncelDonem,
        },
      };
      setDepo(next);
      saveKotaDepo(next);
    },
    [depo]
  );

  const handleYenilemeGunuDegistir = (yeniGun: number) => {
    const gun = clampYenilemeGunu(yeniGun);
    const nextDepo: KotaDepoVerisi = { ...depo, yenilemeGunu: gun };
    setDepo(nextDepo);
    saveKotaDepo(nextDepo);
    setSeciliDonemAnahtari(aktifDonemAnahtari(gun));
    showToast(`Aylık yenileme günü ayın ${gun}'i olarak güncellendi.`);
  };

  // Hesaplamalar
  const kalanKota = Math.max(0, donem.toplamKota - donem.baslangicTaksiti);
  const dagitilanLimitToplami = useMemo(
    () =>
      Math.round(donem.kategoriler.reduce((s, k) => s + k.limit, 0) * 100) / 100,
    [donem.kategoriler]
  );
  const dagitilmamisKota = Math.max(
    0,
    Math.round((kalanKota - dagitilanLimitToplami) * 100) / 100
  );
  const toplamHarcanan = useMemo(
    () => Math.round(donem.harcamalar.reduce((s, h) => s + h.tutar, 0) * 100) / 100,
    [donem.harcamalar]
  );
  const netKalanBakiye = Math.round((kalanKota - toplamHarcanan) * 100) / 100;

  const parseSayi = (raw: string): number => {
    const cleaned = raw.trim().replace(",", ".");
    if (!cleaned) return 0;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : NaN;
  };

  const handleKotaKaydet = (e: React.FormEvent) => {
    e.preventDefault();
    setQuotaError(null);

    const yeniKota = parseSayi(kotaInput);
    const yeniTaksit = parseSayi(taksitInput);

    if (Number.isNaN(yeniKota) || yeniKota < 0) {
      setQuotaError("Geçerli bir toplam kota tutarı girin.");
      return;
    }
    if (Number.isNaN(yeniTaksit) || yeniTaksit < 0) {
      setQuotaError("Geçerli bir başlangıç taksiti tutarı girin.");
      return;
    }

    const { donem: guncel, olceklendi } = kotaAyarlariniGuncelle(
      donem,
      yeniKota,
      yeniTaksit
    );
    persistDonem(guncel);

    if (olceklendi) {
      showToast(
        "Kota güncellendi ve kategori limitleri aynı oranda düşürüldü."
      );
    } else {
      showToast("Kota ve başlangıç taksiti kaydedildi.");
    }
  };

  const handleKategoriEkle = (e: React.FormEvent) => {
    e.preventDefault();
    setKatError(null);

    const ad = yeniKatAd.trim();
    const limit = parseSayi(yeniKatLimit);

    if (!ad) {
      setKatError("Kategori adı girin.");
      return;
    }
    if (Number.isNaN(limit) || limit <= 0) {
      setKatError("0'dan büyük bir limit girin.");
      return;
    }
    if (limit > dagitilmamisKota + 0.001) {
      setKatError(
        `Limitler toplamı kalan kotayı aşamaz. En fazla ${para(dagitilmamisKota)} tanımlayabilirsiniz.`
      );
      return;
    }

    const yeniKat: KotaKategori = {
      id: `kat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      ad,
      limit: Math.round(limit * 100) / 100,
    };

    persistDonem({
      ...donem,
      kategoriler: [...donem.kategoriler, yeniKat],
    });
    setYeniKatAd("");
    setYeniKatLimit("");
    setShowNewCategoryForm(false);
    showToast(`"${ad}" kategorisi eklendi.`);
  };

  const handleKategoriDuzenleBaslat = (kat: KotaKategori) => {
    setEditingKatId(kat.id);
    setEditKatAd(kat.ad);
    setEditKatLimit(String(kat.limit));
    setEditKatError(null);
    setConfirmDeleteKatId(null);
  };

  const handleKategoriDuzenleKaydet = (katId: string) => {
    setEditKatError(null);
    const ad = editKatAd.trim();
    const yeniLimit = parseSayi(editKatLimit);

    if (!ad) {
      setEditKatError("Kategori adı boş olamaz.");
      return;
    }
    if (Number.isNaN(yeniLimit) || yeniLimit < 0) {
      setEditKatError("Geçerli bir limit girin.");
      return;
    }

    const digerToplam = donem.kategoriler
      .filter((k) => k.id !== katId)
      .reduce((s, k) => s + k.limit, 0);
    const maxIzinVerilen = Math.max(
      0,
      Math.round((kalanKota - digerToplam) * 100) / 100
    );

    if (yeniLimit > maxIzinVerilen + 0.001) {
      setEditKatError(
        `En fazla ${para(maxIzinVerilen)} limit belirleyebilirsiniz.`
      );
      return;
    }

    persistDonem({
      ...donem,
      kategoriler: donem.kategoriler.map((k) =>
        k.id === katId
          ? { ...k, ad, limit: Math.round(yeniLimit * 100) / 100 }
          : k
      ),
    });
    setEditingKatId(null);
    showToast("Kategori güncellendi.");
  };

  const handleKategoriSil = (katId: string) => {
    persistDonem({
      ...donem,
      kategoriler: donem.kategoriler.filter((k) => k.id !== katId),
      harcamalar: donem.harcamalar.filter((h) => h.kategoriId !== katId),
    });
    setConfirmDeleteKatId(null);
    showToast("Kategori silindi.");
  };

  const harcamaKaydet = (
    katId: string,
    aciklamaRaw: string,
    tutarRaw: string,
    kartAdiRaw?: string
  ): boolean => {
    const aciklama = aciklamaRaw.trim();
    const tutar = parseSayi(tutarRaw);
    if (!katId || !aciklama || Number.isNaN(tutar) || tutar <= 0) {
      return false;
    }

    const kartAdi = kartAdiRaw?.trim() || undefined;
    const yeniHarcama: KotaHarcama = {
      id: `harcama_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      kategoriId: katId,
      aciklama,
      tutar: Math.round(tutar * 100) / 100,
      kartAdi,
      tarih: bugununTarihiISO(),
      createdAt: new Date().toISOString(),
    };

    persistDonem({
      ...donem,
      harcamalar: [yeniHarcama, ...donem.harcamalar],
    });
    return true;
  };

  const handleHizliHarcamaEkle = (e: React.FormEvent) => {
    e.preventDefault();
    setHarcamaError(null);
    if (!harcamaKatId) {
      setHarcamaError("Önce bir kategori seçin.");
      return;
    }
    if (!harcamaAciklama.trim()) {
      setHarcamaError("Harcama açıklaması girin.");
      return;
    }
    const tutar = parseSayi(harcamaTutar);
    if (Number.isNaN(tutar) || tutar <= 0) {
      setHarcamaError("0'dan büyük bir tutar girin.");
      return;
    }

    if (harcamaKaydet(harcamaKatId, harcamaAciklama, harcamaTutar, harcamaKartAdi)) {
      setHarcamaAciklama("");
      setHarcamaTutar("");
      setHarcamaKartAdi("");
    }
  };

  const handleInlineHarcamaEkle = (e: React.FormEvent, katId: string) => {
    e.preventDefault();
    if (harcamaKaydet(katId, inlineAciklama, inlineTutar, inlineKartAdi)) {
      setInlineAciklama("");
      setInlineTutar("");
      setInlineKartAdi("");
      setInlineKatId(null);
    }
  };

  const handleHarcamaSil = (harcamaId: string) => {
    persistDonem({
      ...donem,
      harcamalar: donem.harcamalar.filter((h) => h.id !== harcamaId),
    });
  };

  if (!isLoaded) {
    return (
      <div className="h-48 animate-pulse rounded-2xl bg-surface-raised border border-border" />
    );
  }

  const isCurrentPeriod = seciliDonemAnahtari === guncelAktifAnahtar;

  return (
    <div className="space-y-5 animate-in fade-in duration-150 w-full min-w-0">
      {/* Toast */}
      {toastMesaj && (
        <div className="p-3.5 rounded-2xl bg-success-bg border border-success-border flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-foreground min-w-0">
            <span>✅</span>
            <span className="break-words">{toastMesaj}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMesaj(null)}
            className="icon-button h-7 w-7 shrink-0"
          >
            <CloseIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 1. DÖNEM & YENİLEME GÜNÜ ÇUBUĞU */}
      <div className="ds-card p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 min-w-0">
        <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto min-w-0">
          <div className="flex flex-1 sm:flex-initial min-w-0 items-center justify-between p-1 rounded-xl bg-surface-raised border border-border">
            <button
              type="button"
              onClick={() =>
                setSeciliDonemAnahtari(donemKaydir(seciliDonemAnahtari, -1))
              }
              className="w-8 h-8 flex items-center justify-center rounded-lg text-foreground hover:bg-surface transition cursor-pointer shrink-0"
              aria-label="Önceki dönem"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            <div className="px-2 sm:px-3 py-1 text-xs sm:text-sm font-bold text-foreground text-center flex items-center justify-center gap-1.5 min-w-0 flex-1">
              <CalendarIcon className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="truncate">
                {donemTarihAraligiEtiketi(seciliDonemAnahtari, depo.yenilemeGunu)}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                setSeciliDonemAnahtari(donemKaydir(seciliDonemAnahtari, 1))
              }
              className="w-8 h-8 flex items-center justify-center rounded-lg text-foreground hover:bg-surface transition cursor-pointer shrink-0"
              aria-label="Sonraki dönem"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>

          {!isCurrentPeriod && (
            <button
              type="button"
              onClick={() => setSeciliDonemAnahtari(guncelAktifAnahtar)}
              className="accent-button h-9 px-2.5 text-xs shrink-0"
            >
              Bu Dönem
            </button>
          )}
        </div>

        {/* Yenileme Günü Seçici */}
        <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto min-w-0">
          <label
            htmlFor="kota-yenileme-gunu"
            className="text-xs font-semibold text-muted whitespace-nowrap shrink-0"
          >
            Yenileme Günü:
          </label>
          <select
            id="kota-yenileme-gunu"
            value={depo.yenilemeGunu}
            onChange={(e) => handleYenilemeGunuDegistir(Number(e.target.value))}
            className="field h-9 w-auto max-w-full min-w-0 py-1 px-3 text-xs font-bold"
          >
            {Array.from({ length: 31 }, (_, i) => i + 1).map((gun) => (
              <option key={gun} value={gun}>
                Her ayın {gun}&apos;i
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. ÖZET KUTULARI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="ds-card p-3 sm:p-4 border-l-4 border-l-primary min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted block truncate">
            Toplam Kota
          </span>
          <span className="text-base sm:text-xl font-extrabold text-foreground tabular-nums block my-1 truncate">
            {para(donem.toplamKota)}
          </span>
          <span className="text-[10px] sm:text-[11px] text-muted block truncate">
            Dönemlik üst sınır
          </span>
        </div>

        <div className="ds-card p-3 sm:p-4 border-l-4 border-l-amber-500 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted block truncate">
            Başlangıç Taksiti
          </span>
          <span className="text-base sm:text-xl font-extrabold text-foreground tabular-nums block my-1 truncate">
            {para(donem.baslangicTaksiti)}
          </span>
          <span className="text-[10px] sm:text-[11px] text-muted block truncate">
            Kotadan düşülen taksit
          </span>
        </div>

        <div className="ds-card p-3 sm:p-4 border-l-4 border-l-sky-500 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 block truncate">
            Kalan Kota
          </span>
          <span className="text-base sm:text-xl font-extrabold text-foreground tabular-nums block my-1 truncate">
            {para(kalanKota)}
          </span>
          <span className="text-[10px] sm:text-[11px] text-muted block truncate tabular-nums">
            Dağıtılan: {para(dagitilanLimitToplami)} • Boşta: {para(dagitilmamisKota)}
          </span>
        </div>

        <div
          className={`ds-card p-3 sm:p-4 border-l-4 min-w-0 ${
            netKalanBakiye < 0 ? "border-l-danger" : "border-l-success"
          }`}
        >
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted block truncate">
            Harcanan &amp; Kalan
          </span>
          <span
            className={`text-base sm:text-xl font-extrabold tabular-nums block my-1 truncate ${
              netKalanBakiye < 0 ? "text-danger" : "text-foreground"
            }`}
          >
            {para(netKalanBakiye)}
          </span>
          <span className="text-[10px] sm:text-[11px] text-muted block truncate tabular-nums">
            Harcanan: {para(toplamHarcanan)}
          </span>
        </div>
      </div>

      {/* 3. KOTA & BAŞLANGIÇ TAKSİTİ AYARLAMA + HIZLI HARCAMA GİRİŞİ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start min-w-0">
        <form
          onSubmit={handleKotaKaydet}
          className="ds-card p-3.5 sm:p-4 lg:col-span-5 space-y-3 min-w-0"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
              🎯 Kota &amp; Başlangıç Taksiti
            </h3>
            <span className="text-[11px] text-muted tabular-nums">
              Kalan: <strong className="text-foreground">{para(kalanKota)}</strong>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 min-w-0">
            <div className="space-y-1 min-w-0">
              <label className="text-[11px] font-semibold text-muted block truncate">
                Toplam Kota (₺)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={kotaInput}
                onChange={(e) => setKotaInput(e.target.value)}
                placeholder="50000"
                className="field w-full min-w-0 h-9 text-xs font-bold tabular-nums"
              />
            </div>

            <div className="space-y-1 min-w-0">
              <label className="text-[11px] font-semibold text-muted block truncate">
                Başlangıç Taksiti (₺)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={taksitInput}
                onChange={(e) => setTaksitInput(e.target.value)}
                placeholder="15000"
                className="field w-full min-w-0 h-9 text-xs font-bold tabular-nums"
              />
            </div>
          </div>

          {quotaError && (
            <p className="text-[11px] font-medium text-danger">{quotaError}</p>
          )}

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[11px] text-muted leading-snug min-w-0">
              Başlangıç taksiti artarsa kategori limitleri aynı oranda düşer.
            </span>
            <button
              type="submit"
              className="primary-button h-9 px-3.5 text-xs font-semibold shrink-0"
            >
              Kaydet
            </button>
          </div>
        </form>

        {/* Hızlı Harcama Ekle */}
        <form
          onSubmit={handleHizliHarcamaEkle}
          className="ds-card p-3.5 sm:p-4 lg:col-span-7 space-y-3 min-w-0"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
              💸 Harcama Ekle
            </h3>
            <span className="text-[11px] text-muted">
              Seçili kategorinin kotasından düşer
            </span>
          </div>

          {donem.kategoriler.length === 0 ? (
            <div className="py-3 text-xs text-muted border border-dashed border-border rounded-xl text-center">
              Harcama girebilmek için aşağıdan önce bir kategori oluşturun.
            </div>
          ) : (
            <div className="space-y-2 min-w-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
                <select
                  value={harcamaKatId}
                  onChange={(e) => setHarcamaKatId(e.target.value)}
                  className="field w-full min-w-0 h-9 py-1 text-xs font-semibold"
                >
                  {donem.kategoriler.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.ad} ({para(k.limit)})
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={harcamaKartAdi}
                  onChange={(e) => setHarcamaKartAdi(e.target.value)}
                  placeholder="Kart (Örn: Garanti, Nakit)"
                  className="field w-full min-w-0 h-9 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 min-w-0">
                <div className="sm:col-span-7 min-w-0">
                  <input
                    type="text"
                    value={harcamaAciklama}
                    onChange={(e) => setHarcamaAciklama(e.target.value)}
                    placeholder="Örn: Sushi"
                    className="field w-full min-w-0 h-9 text-xs"
                  />
                </div>

                <div className="sm:col-span-5 flex gap-1.5 min-w-0">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={harcamaTutar}
                    onChange={(e) => setHarcamaTutar(e.target.value)}
                    placeholder="Tutar (₺)"
                    className="field h-9 text-xs font-bold tabular-nums flex-1 min-w-0 w-full"
                  />
                  <button
                    type="submit"
                    className="primary-button h-9 px-4 text-xs font-semibold shrink-0"
                  >
                    Ekle
                  </button>
                </div>
              </div>
              {harcamaError && (
                <p className="text-[11px] font-medium text-danger">{harcamaError}</p>
              )}
            </div>
          )}
        </form>
      </div>

      {/* 4. KATEGORİLER BAŞLIK & YENİ KATEGORİ FORMU */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-foreground">
              Kategoriler ({donem.kategoriler.length})
            </h3>
            <span className="ds-badge ds-badge-neutral text-[11px] tabular-nums">
              Dağıtılabilir Kota: <strong>{para(dagitilmamisKota)}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowNewCategoryForm((v) => !v);
              setKatError(null);
            }}
            className="primary-button h-9 px-3 text-xs font-semibold self-start sm:self-auto"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            <span>{showNewCategoryForm ? "Formu Kapat" : "Yeni Kategori"}</span>
          </button>
        </div>

        {showNewCategoryForm && (
          <form
            onSubmit={handleKategoriEkle}
            className="ds-card p-3.5 sm:p-4 space-y-2.5 border-primary/40 animate-in fade-in duration-150 min-w-0"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-foreground">
                Yeni Kategori Oluştur
              </span>
              <span className="text-[11px] text-muted tabular-nums">
                Kullanılabilir maksimum limit: <strong>{para(dagitilmamisKota)}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 min-w-0">
              <div className="sm:col-span-6 min-w-0">
                <input
                  type="text"
                  value={yeniKatAd}
                  onChange={(e) => setYeniKatAd(e.target.value)}
                  placeholder="Kategori adı (Örn: Mutfak, Eğlence, İhtiyaç)"
                  className="field w-full min-w-0 h-9 text-xs"
                />
              </div>
              <div className="sm:col-span-4 min-w-0">
                <input
                  type="text"
                  inputMode="decimal"
                  value={yeniKatLimit}
                  onChange={(e) => setYeniKatLimit(e.target.value)}
                  placeholder={`Limit (₺) — En fazla ${dagitilmamisKota}`}
                  className="field w-full min-w-0 h-9 text-xs font-bold tabular-nums"
                />
              </div>
              <div className="sm:col-span-2 flex gap-1.5 min-w-0">
                <button
                  type="submit"
                  className="primary-button h-9 flex-1 text-xs font-semibold"
                >
                  Oluştur
                </button>
              </div>
            </div>

            {katError && (
              <p className="text-[11px] font-medium text-danger">{katError}</p>
            )}
          </form>
        )}

        {/* 5. KATEGORİ KARTLARI (EN FAZLA 3 KOLON YAN YANA, SONRASI ALTA) */}
        {donem.kategoriler.length === 0 ? (
          <div className="ds-card p-8 text-center space-y-2 border-dashed">
            <span className="text-3xl block">🎯</span>
            <h4 className="text-sm font-bold text-foreground">
              Henüz Kategori Oluşturulmamış
            </h4>
            <p className="text-xs text-muted max-w-md mx-auto">
              Yukarıdan toplam kotanızı ve başlangıç taksitinizi belirleyin, ardından
              Mutfak, Eğlence veya İhtiyaç gibi kategoriler ekleyip limitlerini tanımlayın.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {donem.kategoriler.map((kat) => {
              const katHarcamalari = donem.harcamalar.filter(
                (h) => h.kategoriId === kat.id
              );
              const harcanan =
                Math.round(
                  katHarcamalari.reduce((s, h) => s + h.tutar, 0) * 100
                ) / 100;
              const kalan = Math.round((kat.limit - harcanan) * 100) / 100;
              const yuzde =
                kat.limit > 0
                  ? Math.min(100, Math.round((harcanan / kat.limit) * 100))
                  : harcanan > 0
                  ? 100
                  : 0;
              const asildi = kalan < 0;
              const isEditing = editingKatId === kat.id;
              const isInlineAdding = inlineKatId === kat.id;

              return (
                <div
                  key={kat.id}
                  className={`ds-card p-3.5 sm:p-4 flex flex-col justify-between gap-3 min-w-0 ${
                    asildi ? "border-danger/40" : ""
                  }`}
                >
                  <div className="space-y-2.5 min-w-0">
                    {/* Kart Üst Başlık veya Düzenleme Modu */}
                    {isEditing ? (
                      <div className="space-y-2 p-2.5 rounded-xl bg-surface-raised border border-border min-w-0">
                        <input
                          type="text"
                          value={editKatAd}
                          onChange={(e) => setEditKatAd(e.target.value)}
                          placeholder="Kategori adı"
                          className="field w-full min-w-0 h-8 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          inputMode="decimal"
                          value={editKatLimit}
                          onChange={(e) => setEditKatLimit(e.target.value)}
                          placeholder="Limit (₺)"
                          className="field w-full min-w-0 h-8 text-xs font-bold tabular-nums"
                        />
                        {editKatError && (
                          <p className="text-[11px] font-medium text-danger">
                            {editKatError}
                          </p>
                        )}
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingKatId(null)}
                            className="secondary-button h-7 px-2.5 text-[11px]"
                          >
                            İptal
                          </button>
                          <button
                            type="button"
                            onClick={() => handleKategoriDuzenleKaydet(kat.id)}
                            className="primary-button h-7 px-2.5 text-[11px]"
                          >
                            Kaydet
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-foreground truncate">
                            {kat.ad}
                          </h4>
                          <span className="text-[11px] text-muted tabular-nums">
                            Limit: <strong className="text-foreground">{para(kat.limit)}</strong>
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleKategoriDuzenleBaslat(kat)}
                            className="icon-button h-7 w-7"
                            title="Kategoriyi ve limiti düzenle"
                          >
                            <EditIcon className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeleteKatId === kat.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleKategoriSil(kat.id)}
                                className="danger-button h-7 px-2 text-[11px]"
                              >
                                Sil
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKatId(null)}
                                className="secondary-button h-7 px-2 text-[11px]"
                              >
                                İptal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKatId(kat.id)}
                              className="icon-button h-7 w-7 hover:text-danger"
                              title="Kategoriyi sil"
                            >
                              <TrashIcon className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Kalan & İlerleme Barı */}
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span
                          className={`font-extrabold text-sm tabular-nums ${
                            asildi ? "text-danger" : "text-foreground"
                          }`}
                        >
                          {asildi ? `Aşım: ${para(Math.abs(kalan))}` : `Kalan: ${para(kalan)}`}
                        </span>
                        <span className="text-[11px] text-muted tabular-nums">
                          {para(harcanan)} harcandı
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-surface-raised overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              asildi
                                ? "bg-danger"
                                : yuzde >= 85
                                ? "bg-amber-500"
                                : "bg-primary"
                            }`}
                            style={{ width: `${yuzde}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-bold text-muted tabular-nums">
                          %{yuzde}
                        </span>
                      </div>
                    </div>

                    {/* Kart İçi Harcama Ekleme */}
                    {isInlineAdding ? (
                      <form
                        onSubmit={(e) => handleInlineHarcamaEkle(e, kat.id)}
                        className="p-2 rounded-xl bg-surface-raised border border-border space-y-1.5 min-w-0"
                      >
                        <input
                          type="text"
                          value={inlineKartAdi}
                          onChange={(e) => setInlineKartAdi(e.target.value)}
                          placeholder="Kart (Örn: Garanti, Nakit)"
                          className="field w-full min-w-0 h-8 text-xs"
                        />
                        <input
                          type="text"
                          required
                          value={inlineAciklama}
                          onChange={(e) => setInlineAciklama(e.target.value)}
                          placeholder="Açıklama (Örn: Sushi)"
                          className="field w-full min-w-0 h-8 text-xs"
                        />
                        <div className="flex gap-1.5 min-w-0">
                          <input
                            type="text"
                            inputMode="decimal"
                            required
                            value={inlineTutar}
                            onChange={(e) => setInlineTutar(e.target.value)}
                            placeholder="Tutar (₺)"
                            className="field h-8 text-xs font-bold tabular-nums flex-1 min-w-0 w-full"
                          />
                          <button
                            type="submit"
                            className="primary-button h-8 px-2.5 text-[11px] shrink-0"
                          >
                            Ekle
                          </button>
                          <button
                            type="button"
                            onClick={() => setInlineKatId(null)}
                            className="secondary-button h-8 px-2 text-[11px] shrink-0"
                          >
                            İptal
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setInlineKatId(kat.id);
                          setInlineAciklama("");
                          setInlineTutar("");
                          setInlineKartAdi("");
                        }}
                        className="w-full secondary-button h-8 text-xs justify-center"
                      >
                        <PlusIcon className="w-3.5 h-3.5" />
                        <span>Harcama Ekle</span>
                      </button>
                    )}
                  </div>

                  {/* Harcama Listesi */}
                  <div className="pt-2 border-t border-border space-y-1 max-h-44 overflow-y-auto">
                    {katHarcamalari.length === 0 ? (
                      <p className="text-[11px] text-muted text-center py-2">
                        Henüz harcama girilmemiş.
                      </p>
                    ) : (
                      katHarcamalari.map((h) => (
                        <div
                          key={h.id}
                          className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-surface-raised/60 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-medium text-foreground truncate block">
                              {h.aciklama}
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-muted tabular-nums">
                              <span>{h.tarih.split("-").reverse().join(".")}</span>
                              {h.kartAdi && (
                                <span className="px-1.5 py-0.2 rounded bg-surface border border-border text-foreground-secondary font-medium truncate max-w-[140px]">
                                  {h.kartAdi.trim().toLowerCase() === "nakit"
                                    ? `💵 ${h.kartAdi}`
                                    : `💳 ${h.kartAdi}`}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="font-bold text-foreground tabular-nums">
                              {para(h.tutar)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleHarcamaSil(h.id)}
                              className="icon-button h-6 w-6 hover:text-danger"
                              title="Harcamayı sil"
                            >
                              <CloseIcon className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
