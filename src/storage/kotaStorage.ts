import type {
  KotaDepoVerisi,
  KotaDonemVerisi,
  KotaKategori,
} from "@/domain/kotaTypes";

export const STORAGE_KEY_KOTA = "hane_kota_v1";
export const KOTA_UPDATED_EVENT = "hane-kota:updated";

function notifyChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(KOTA_UPDATED_EVENT));
    window.dispatchEvent(new Event("storage"));
  }
}

export function clampYenilemeGunu(gun: number): number {
  if (!Number.isFinite(gun)) return 1;
  return Math.min(31, Math.max(1, Math.round(gun)));
}

function formatAnahtar(yil: number, ayIndex: number): string {
  return `${yil}-${String(ayIndex + 1).padStart(2, "0")}`;
}

export function anahtarParcala(anahtar: string): { yil: number; ay: number } {
  const [yStr, aStr] = anahtar.split("-");
  const y = parseInt(yStr, 10);
  const a = parseInt(aStr, 10) - 1;
  const now = new Date();
  return {
    yil: Number.isFinite(y) ? y : now.getFullYear(),
    ay: Number.isFinite(a) && a >= 0 && a <= 11 ? a : now.getMonth(),
  };
}

/**
 * Verilen yenileme gününe göre şu anki aktif dönemin anahtarını (YYYY-MM) döner.
 * Örn: Yenileme günü 15 ise, 14 Kasım'da dönem "2026-10" (15 Ekim - 14 Kasım),
 * 15 Kasım'da dönem "2026-11" (15 Kasım - 14 Aralık) olur.
 */
export function aktifDonemAnahtari(
  yenilemeGunu: number,
  refDate: Date = new Date()
): string {
  const gun = clampYenilemeGunu(yenilemeGunu);
  const yil = refDate.getFullYear();
  const ay = refDate.getMonth();
  const ayinSonGunu = new Date(yil, ay + 1, 0).getDate();
  const etkinYenileme = Math.min(gun, ayinSonGunu);

  if (refDate.getDate() >= etkinYenileme) {
    return formatAnahtar(yil, ay);
  }
  const onceki = new Date(yil, ay - 1, 1);
  return formatAnahtar(onceki.getFullYear(), onceki.getMonth());
}

export function donemKaydir(donemAnahtari: string, delta: number): string {
  const { yil, ay } = anahtarParcala(donemAnahtari);
  const d = new Date(yil, ay + delta, 1);
  return formatAnahtar(d.getFullYear(), d.getMonth());
}

export function donemTarihAraligiEtiketi(
  donemAnahtari: string,
  yenilemeGunu: number
): string {
  const { yil, ay } = anahtarParcala(donemAnahtari);
  const gun = clampYenilemeGunu(yenilemeGunu);

  const baslangicAySonu = new Date(yil, ay + 1, 0).getDate();
  const baslangicTarih = new Date(yil, ay, Math.min(gun, baslangicAySonu));

  const sonrakiRef = new Date(yil, ay + 1, 1);
  const sonrakiAySonu = new Date(
    sonrakiRef.getFullYear(),
    sonrakiRef.getMonth() + 1,
    0
  ).getDate();
  const bitisTarih = new Date(
    sonrakiRef.getFullYear(),
    sonrakiRef.getMonth(),
    Math.min(gun, sonrakiAySonu) - 1
  );

  const ayFmt = new Intl.DateTimeFormat("tr-TR", { month: "long" });
  const basAyAdi = ayFmt.format(baslangicTarih);
  const bitAyAdi = ayFmt.format(bitisTarih);

  if (baslangicTarih.getFullYear() !== bitisTarih.getFullYear()) {
    return `${baslangicTarih.getDate()} ${basAyAdi} ${baslangicTarih.getFullYear()} – ${bitisTarih.getDate()} ${bitAyAdi} ${bitisTarih.getFullYear()}`;
  }
  return `${baslangicTarih.getDate()} ${basAyAdi} – ${bitisTarih.getDate()} ${bitAyAdi} ${bitisTarih.getFullYear()}`;
}

export function getKotaDepo(): KotaDepoVerisi {
  if (typeof window === "undefined" || !window.localStorage) {
    return { yenilemeGunu: 1, donemler: {} };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY_KOTA);
    if (!raw) return { yenilemeGunu: 1, donemler: {} };
    const parsed = JSON.parse(raw) as Partial<KotaDepoVerisi>;
    return {
      yenilemeGunu: clampYenilemeGunu(parsed.yenilemeGunu ?? 1),
      donemler:
        parsed.donemler && typeof parsed.donemler === "object"
          ? parsed.donemler
          : {},
    };
  } catch (err) {
    console.error("Error reading kota storage", err);
    return { yenilemeGunu: 1, donemler: {} };
  }
}

export function saveKotaDepo(depo: KotaDepoVerisi): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    localStorage.setItem(STORAGE_KEY_KOTA, JSON.stringify(depo));
    notifyChange();
  } catch (err) {
    console.error("Error saving kota storage", err);
  }
}

/**
 * İstenen dönem varsa onu döner; yoksa en güncel mevcut dönemden
 * kota, başlangıç taksiti ve kategori şablonunu devralarak boş harcama listesiyle oluşturur.
 */
export function getOrCreateKotaDonem(
  depo: KotaDepoVerisi,
  donemAnahtari: string
): KotaDonemVerisi {
  const mevcut = depo.donemler[donemAnahtari];
  if (mevcut) {
    return {
      donemAnahtari: mevcut.donemAnahtari || donemAnahtari,
      toplamKota: Number(mevcut.toplamKota) || 0,
      baslangicTaksiti: Number(mevcut.baslangicTaksiti) || 0,
      kategoriler: Array.isArray(mevcut.kategoriler) ? mevcut.kategoriler : [],
      harcamalar: Array.isArray(mevcut.harcamalar) ? mevcut.harcamalar : [],
    };
  }

  const anahtarlar = Object.keys(depo.donemler).sort((a, b) =>
    b.localeCompare(a)
  );
  const sablonKaynak = anahtarlar.length > 0 ? depo.donemler[anahtarlar[0]] : null;

  return {
    donemAnahtari,
    toplamKota: sablonKaynak ? Number(sablonKaynak.toplamKota) || 0 : 0,
    baslangicTaksiti: sablonKaynak ? Number(sablonKaynak.baslangicTaksiti) || 0 : 0,
    kategoriler: sablonKaynak
      ? (sablonKaynak.kategoriler || []).map((k) => ({ ...k }))
      : [],
    harcamalar: [],
  };
}

function limitleriOranla(
  kategoriler: KotaKategori[],
  oran: number,
  maxToplam: number
): KotaKategori[] {
  const clampedOran = Math.max(0, oran);
  const olcekli = kategoriler.map((k) => ({
    ...k,
    limit: Math.max(0, Math.round(k.limit * clampedOran * 100) / 100),
  }));

  const toplam = olcekli.reduce((s, k) => s + k.limit, 0);
  if (toplam > maxToplam && olcekli.length > 0) {
    const fark = Math.round((toplam - maxToplam) * 100) / 100;
    let maxIdx = 0;
    for (let i = 1; i < olcekli.length; i++) {
      if (olcekli[i].limit > olcekli[maxIdx].limit) {
        maxIdx = i;
      }
    }
    olcekli[maxIdx] = {
      ...olcekli[maxIdx],
      limit: Math.max(0, Math.round((olcekli[maxIdx].limit - fark) * 100) / 100),
    };
  }
  return olcekli;
}

/**
 * Toplam kota ve başlangıç taksitini günceller.
 * - Başlangıç taksiti artarsa kategori limitleri aynı oranda orantılı olarak düşürülür.
 * - Toplam kota azalması nedeniyle kalan kota mevcut limit toplamının altına inerse
 *   kategori limitleri yeni kalan kotaya sığacak şekilde orantılı olarak düşürülür.
 */
export function kotaAyarlariniGuncelle(
  donem: KotaDonemVerisi,
  yeniToplamKota: number,
  yeniBaslangicTaksiti: number
): { donem: KotaDonemVerisi; olceklendi: boolean } {
  const guvenliKota = Math.max(0, Number(yeniToplamKota) || 0);
  const guvenliTaksit = Math.max(0, Number(yeniBaslangicTaksiti) || 0);

  const eskiKalanKota = Math.max(0, donem.toplamKota - donem.baslangicTaksiti);
  const yeniKalanKota = Math.max(0, guvenliKota - guvenliTaksit);
  const mevcutLimitToplami = donem.kategoriler.reduce((s, k) => s + k.limit, 0);

  let guncelKategoriler = donem.kategoriler;
  let olceklendi = false;

  if (
    guvenliTaksit > donem.baslangicTaksiti &&
    donem.kategoriler.length > 0 &&
    mevcutLimitToplami > 0
  ) {
    const oran = eskiKalanKota > 0 ? yeniKalanKota / eskiKalanKota : 0;
    guncelKategoriler = limitleriOranla(donem.kategoriler, oran, yeniKalanKota);
    olceklendi = true;
  } else if (
    yeniKalanKota < mevcutLimitToplami &&
    donem.kategoriler.length > 0 &&
    mevcutLimitToplami > 0
  ) {
    const oran = yeniKalanKota / mevcutLimitToplami;
    guncelKategoriler = limitleriOranla(donem.kategoriler, oran, yeniKalanKota);
    olceklendi = true;
  }

  return {
    donem: {
      ...donem,
      toplamKota: guvenliKota,
      baslangicTaksiti: guvenliTaksit,
      kategoriler: guncelKategoriler,
    },
    olceklendi,
  };
}
