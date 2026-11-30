export interface KotaKategori {
  id: string;
  ad: string;
  limit: number;
}

export interface KotaHarcama {
  id: string;
  kategoriId: string;
  aciklama: string;
  tutar: number;
  kartAdi?: string;
  tarih: string; // YYYY-MM-DD
  createdAt: string;
}

export interface KotaDonemVerisi {
  donemAnahtari: string; // YYYY-MM (Dönemin başladığı ay)
  toplamKota: number;
  baslangicTaksiti: number;
  kategoriler: KotaKategori[];
  harcamalar: KotaHarcama[];
}

export interface KotaDepoVerisi {
  yenilemeGunu: number; // 1 - 31 (Her ay dönemin yenileneceği gün)
  donemler: Record<string, KotaDonemVerisi>;
}
