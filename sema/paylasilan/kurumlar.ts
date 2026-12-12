// Kurumlar Vergisi Beyannamesi (form code 1010, template KURUMLAR_28).
// The declaration is read in eight separate parts, one LLM call each, because
// the same labels (Ticari Bilanço Karı, KKEG, ...) repeat across sections and a
// single call mixes them up. Every code therefore starts with its part:
//   KUR.P<part>.<LABEL>            single value
//   KUR.P<part>.<LABEL>.PREV|.CUR  two-column statement line (previous / current year)
//   KUR.P8.<TABLE>.<row>.<COL>     annex table cell

export type KurBox = {
  code: string;
  label: string;
  group: string;
  value_type?: 'number' | 'text' | 'boolean';
};

const B = (group: string, slug: string, label: string, value_type: KurBox['value_type'] = 'number'): KurBox => ({
  code: `KUR.${group}.${slug}`,
  label,
  group,
  value_type
});

// A statement line printed in two columns: previous year first, current year second.
const two = (group: string, slug: string, label: string): KurBox[] => [
  B(group, `${slug}.PREV`, `${label} — Önceki Yıl`),
  B(group, `${slug}.CUR`, `${label} — Cari Yıl`)
];

export const KURUMLAR_PARTS = [
  { id: 'P1', title: 'Beyanname Başlığı', page: '1' },
  { id: 'P2', title: 'Ticari Kazanç ve Matrah', page: '1-2' },
  { id: 'P3', title: 'Yurt İçi Asgari Kurumlar Vergisi', page: '2-3' },
  { id: 'P4', title: 'Vergi Bildirimi ve Mahsuplar', page: '3-4' },
  { id: 'P5', title: 'Ek Bilgiler', page: '4' },
  { id: 'P6', title: 'Bilanço (Aktif / Pasif)', page: '5-6' },
  { id: 'P7', title: 'Gelir Tablosu', page: '6-7' },
  { id: 'P8', title: 'Ek Tablolar', page: '7-8' }
];

const P1: KurBox[] = [
  B('P1', 'VERGI_DAIRESI', 'Vergi Dairesi', 'text'),
  B('P1', 'DONEM_TIPI', 'Dönem Tipi', 'text'),
  B('P1', 'YIL', 'Yıl'),
  B('P1', 'ONAY_ZAMANI', 'Onay Zamanı', 'text'),
  B('P1', 'VKN', 'Vergi Kimlik Numarası', 'text'),
  B('P1', 'UNVAN', 'Ünvan', 'text')
];

const P2: KurBox[] = [
  B('P2', 'TICARI_BILANCO_KARI', 'Ticari Bilanço Karı'),
  B('P2', 'ISTIRAK_KAZANCLARI', 'İştirak Kazançları'),
  B('P2', 'ISTISNA_KAZANCLAR', 'İstisna Kazançlar'),
  B('P2', 'DIGER_KAZANCLAR', 'Diğer Kazançlar'),
  B('P2', 'ZARAR_MAHSUBU', 'Zarar Mahsubu'),
  B('P2', 'KKEG', 'Kanunen Kabul Edilmeyen Giderler'),
  B('P2', 'ILAVELER_TOPLAM', 'İLAVELER TOPLAMI'),
  B('P2', 'INDIRIMLER', 'İNDİRİMLER'),
  B('P2', 'INDIRIMLER_TOPLAM', 'İNDİRİMLER TOPLAMI'),
  B('P2', 'INDIRIME_ESAS_TUTAR', 'İndirime Esas Tutar'),
  B('P2', 'DONEM_SAFI_KURUM_KAZANCI', 'Dönem Safi Kurum Kazancı'),
  B('P2', 'GENEL_ORANA_TABI_MATRAH', 'Genel Orana Tabi Matrah')
];

const P3: KurBox[] = [
  B('P3', 'TICARI_BILANCO_KARI', 'Yurt İçi Asgari Kurumlar Vergisi - Ticari Bilanço Karı'),
  B('P3', 'KKEG', 'Yurt İçi Asgari Kurumlar Vergisi - Kanunen Kabul Edilmeyen Giderler'),
  B('P3', 'ISTISNALAR', 'Yurt İçi Asgari Kurumlar Vergisi - İstisnalar'),
  B('P3', 'INDIRIMLER', 'Yurt İçi Asgari Kurumlar Vergisi - İndirimler'),
  B('P3', 'MATRAH', 'Yurt İçi Asgari Kurumlar Vergisi Matrahı'),
  B('P3', 'ORAN', 'Yurt İçi Asgari Kurumlar Vergisi Oranı (%)'),
  B('P3', 'HESAPLANAN', 'Hesaplanan Yurt İçi Asgari Kurumlar Vergisi'),
  B('P3', 'MAHSUP', 'Mahsup Edilecek Asgari Kurumlar Vergisi'),
  B('P3', 'ODENECEK', 'Ödenecek Asgari Kurumlar Vergisi')
];

const P4: KurBox[] = [
  B('P4', 'MATRAH', 'Kurumlar Vergisi Matrahı'),
  B('P4', 'ORAN', 'Kurumlar Vergisi Oranı (%)'),
  B('P4', 'HESAPLANAN_KV', 'Hesaplanan Kurumlar Vergisi'),
  B('P4', 'MAHSUP_GECICI', 'Mahsup Edilecek Geçici Vergi'),
  B('P4', 'MAHSUP_TEVKIFAT', 'Mahsup Edilecek Tevkifat'),
  B('P4', 'MAHSUP_DIGER', 'Diğer Mahsuplar'),
  B('P4', 'MAHSUP_TOPLAM', 'Mahsup Edilecek Vergiler Toplamı'),
  B('P4', 'ODENECEK_KV', 'Ödenecek Kurumlar Vergisi'),
  B('P4', 'IADE', 'İade Edilecek Kurumlar Vergisi'),
  B('P4', 'DAMGA', 'Damga Vergisi'),
  B('P4', 'TAHAKKUK_TOPLAM', 'Tahakkuk Toplam'),
  B('P4', 'GV_STOPAJ', 'Gelir Vergisi Stopajı')
];

const P5: KurBox[] = [
  B('P5', 'DEVIREN_INDIRIM', 'Devreden İndirimler'),
  B('P5', 'DEVIREN_KKEG', 'Devreden Kanunen Kabul Edilmeyen Giderler'),
  B('P5', 'DEVIREN_ZARAR', 'Devreden Zarar'),
  B('P5', 'BILANCO_ESASI', 'Bilanço Esasına Göre Defter Tutuyor musunuz?', 'boolean'),
  B('P5', 'KONSOLIDE', 'Konsolide Beyanname Veriyor musunuz?', 'boolean'),
  B('P5', 'TRANSFER_FIYATLANDIRMA', 'Transfer Fiyatlandırması Yoluyla Örtülü Kazanç Dağıtımı Var mı?', 'boolean'),
  B('P5', 'KONTROLLU_YABANCI', 'Kontrollü Yabancı Şirket Var mı?', 'boolean'),
  B('P5', 'YURT_DISI_FAALIYET', 'Yurt Dışında Faaliyet Var mı?', 'boolean'),
  B('P5', 'ARGE_INDIRIMI', 'Ar-Ge veya Tasarım İndirimi Uyguluyor musunuz?', 'boolean'),
  B('P5', 'GERCEK_FAYDALANICI_VAR', 'Gerçek Faydalanıcı Bilgisi Verildi mi?', 'boolean')
];

const P6: KurBox[] = [
  ...two('P6', 'DONEN_VARLIKLAR', 'I. Dönen Varlıklar'),
  ...two('P6', 'HAZIR_DEGERLER', 'A. Hazır Değerler'),
  ...two('P6', 'MENKUL_KIYMETLER', 'B. Menkul Kıymetler'),
  ...two('P6', 'TICARI_ALACAKLAR', 'C. Ticari Alacaklar'),
  ...two('P6', 'DIGER_ALACAKLAR', 'D. Diğer Alacaklar'),
  ...two('P6', 'STOKLAR', 'E. Stoklar'),
  ...two('P6', 'GELECEK_AYLARA_AIT', 'F. Gelecek Aylara Ait Giderler ve Gelir Tahakkukları'),
  ...two('P6', 'DIGER_DONEN_VARLIKLAR', 'G. Diğer Dönen Varlıklar'),
  ...two('P6', 'DURAN_VARLIKLAR', 'II. Duran Varlıklar'),
  ...two('P6', 'DURAN_TICARI_ALACAKLAR', 'A. Ticari Alacaklar (Duran)'),
  ...two('P6', 'DURAN_DIGER_ALACAKLAR', 'B. Diğer Alacaklar (Duran)'),
  ...two('P6', 'MALI_DURAN_VARLIKLAR', 'C. Mali Duran Varlıklar'),
  ...two('P6', 'MADDI_DURAN_VARLIKLAR', 'D. Maddi Duran Varlıklar'),
  ...two('P6', 'MADDI_OLMAYAN_DURAN_VARLIKLAR', 'E. Maddi Olmayan Duran Varlıklar'),
  ...two('P6', 'OZEL_TUKENMEYE_TABI_VARLIKLAR', 'F. Özel Tükenmeye Tabi Varlıklar'),
  ...two('P6', 'GELECEK_YILLARA_AIT', 'G. Gelecek Yıllara Ait Giderler ve Gelir Tahakkukları'),
  ...two('P6', 'DIGER_DURAN_VARLIKLAR', 'H. Diğer Duran Varlıklar'),
  ...two('P6', 'AKTIF_TOPLAM', 'AKTİF (VARLIKLAR) TOPLAMI'),
  ...two('P6', 'KISA_VADELI_YABANCI_KAYNAKLAR', 'I. Kısa Vadeli Yabancı Kaynaklar'),
  ...two('P6', 'KV_MALI_BORCLAR', 'A. Mali Borçlar (Kısa Vadeli)'),
  ...two('P6', 'KV_TICARI_BORCLAR', 'B. Ticari Borçlar (Kısa Vadeli)'),
  ...two('P6', 'KV_DIGER_BORCLAR', 'C. Diğer Borçlar (Kısa Vadeli)'),
  ...two('P6', 'KV_ALINAN_AVANSLAR', 'D. Alınan Avanslar'),
  ...two('P6', 'KV_ODENECEK_VERGI', 'E. Ödenecek Vergi ve Diğer Yükümlülükler'),
  ...two('P6', 'KV_DIGER', 'F. Diğer Kısa Vadeli Yabancı Kaynaklar'),
  ...two('P6', 'UZUN_VADELI_YABANCI_KAYNAKLAR', 'II. Uzun Vadeli Yabancı Kaynaklar'),
  ...two('P6', 'UV_MALI_BORCLAR', 'A. Mali Borçlar (Uzun Vadeli)'),
  ...two('P6', 'UV_TICARI_BORCLAR', 'B. Ticari Borçlar (Uzun Vadeli)'),
  ...two('P6', 'UV_DIGER_BORCLAR', 'C. Diğer Borçlar (Uzun Vadeli)'),
  ...two('P6', 'UV_DIGER', 'D. Diğer Uzun Vadeli Yabancı Kaynaklar'),
  ...two('P6', 'OZ_KAYNAKLAR', 'III. Öz Kaynaklar'),
  ...two('P6', 'ODENMIS_SERMAYE', 'A. Ödenmiş Sermaye'),
  ...two('P6', 'SERMAYE_YEDEKLERI', 'B. Sermaye Yedekleri'),
  ...two('P6', 'KAR_YEDEKLERI', 'C. Kâr Yedekleri'),
  ...two('P6', 'GECMIS_YIL_KARLARI', 'D. Geçmiş Yıllar Kârları'),
  ...two('P6', 'GECMIS_YIL_ZARARLARI', 'E. Geçmiş Yıllar Zararları (-)'),
  ...two('P6', 'DONEM_NET_KARI', 'F. Dönem Net Kârı (Zararı)'),
  ...two('P6', 'OZ_KAYNAKLAR_TOPLAM', 'Öz Kaynaklar Toplamı'),
  ...two('P6', 'PASIF_TOPLAM', 'PASİF (KAYNAKLAR) TOPLAMI')
];

const P7: KurBox[] = [
  ...two('P7', 'BRUT_SATISLAR', 'A. Brüt Satışlar'),
  ...two('P7', 'SATIS_INDIRIMLERI', 'B. Satış İndirimleri (-)'),
  ...two('P7', 'NET_SATISLAR', 'C. Net Satışlar'),
  ...two('P7', 'SATISLARIN_MALIYETI', 'D. Satışların Maliyeti (-)'),
  ...two('P7', 'BRUT_SATIS_KARI', 'BRÜT SATIŞ KÂRI VEYA ZARARI'),
  ...two('P7', 'FAALIYET_GIDERLERI', 'E. Faaliyet Giderleri (-)'),
  ...two('P7', 'FAALIYET_KARI', 'FAALİYET KÂRI VEYA ZARARI'),
  ...two('P7', 'DIGER_OLAGAN_GELIR', 'F. Diğer Faaliyetlerden Olağan Gelir ve Kârlar'),
  ...two('P7', 'DIGER_OLAGAN_GIDER', 'G. Diğer Faaliyetlerden Olağan Gider ve Zararlar (-)'),
  ...two('P7', 'FINANSMAN_GIDERLERI', 'H. Finansman Giderleri (-)'),
  ...two('P7', 'OLAGAN_KAR', 'OLAĞAN KÂR VEYA ZARAR'),
  ...two('P7', 'OLAGANDISI_GELIR', 'I. Olağandışı Gelir ve Kârlar'),
  ...two('P7', 'OLAGANDISI_GIDER', 'J. Olağandışı Gider ve Zararlar (-)'),
  ...two('P7', 'DONEM_KARI', 'DÖNEM KÂRI VEYA ZARARI'),
  ...two('P7', 'VERGI_KARSILIGI', 'K. Dönem Kârı Vergi ve Diğer Yasal Yükümlülük Karşılıkları (-)'),
  ...two('P7', 'DONEM_NET_KARI', 'DÖNEM NET KÂRI VEYA ZARARI')
];

const partners: KurBox[] = [];
for (let row = 1; row <= 5; row += 1) {
  partners.push(B('P8', `ORTAK.${row}.AD_UNVAN`, `Ortak ${row} - Adı Soyadı / Ünvanı`, 'text'));
  partners.push(B('P8', `ORTAK.${row}.VKN`, `Ortak ${row} - Vergi Kimlik Numarası`, 'text'));
  partners.push(B('P8', `ORTAK.${row}.SERMAYE`, `Ortak ${row} - Sermaye Payı`));
  partners.push(B('P8', `ORTAK.${row}.HISSE_ORANI`, `Ortak ${row} - Hisse Oranı (%)`));
}

const fx: KurBox[] = [];
for (let row = 1; row <= 5; row += 1) {
  fx.push(B('P8', `DOVIZ.${row}.CINSI`, `Döviz Pozisyonu ${row} - Döviz Cinsi`, 'text'));
  fx.push(B('P8', `DOVIZ.${row}.TUTAR`, `Döviz Pozisyonu ${row} - Tutar`));
  fx.push(B('P8', `DOVIZ.${row}.KUR`, `Döviz Pozisyonu ${row} - Kur`));
  fx.push(B('P8', `DOVIZ.${row}.TL_KARSILIGI`, `Döviz Pozisyonu ${row} - TL Karşılığı`));
}

const kkeg: KurBox[] = [];
for (let row = 1; row <= 8; row += 1) {
  kkeg.push(B('P8', `KKEG.${row}.KOD`, `KKEG Detayı ${row} - Kodu`, 'text'));
  kkeg.push(B('P8', `KKEG.${row}.ACIKLAMA`, `KKEG Detayı ${row} - Açıklaması`, 'text'));
  kkeg.push(B('P8', `KKEG.${row}.TUTAR`, `KKEG Detayı ${row} - Tutarı (4 ondalık)`));
}

const P8: KurBox[] = [
  ...partners,
  ...fx,
  ...kkeg,
  B('P8', 'GERCEK_FAYDALANICI', 'Gerçek Faydalanıcı Bilgileri', 'text')
];

export const KURUMLAR_BOXES: KurBox[] = [...P1, ...P2, ...P3, ...P4, ...P5, ...P6, ...P7, ...P8];

export const KURUMLAR_PART_IDS = KURUMLAR_PARTS.map((part) => part.id);

// Extra reading rules per part, appended to the extraction prompt.
export const KURUMLAR_NOTES: Record<string, string[]> = {
  P1: [
    'This part is only the header of the return (page 1). Read the tax office, the period type, the year, the approval timestamp, the tax number and the taxpayer name.',
    'Copy the taxpayer name exactly as printed, including the company suffix.'
  ],
  P2: [
    'Read only the commercial profit / tax base section: from "Ticari Bilanço Karı" through "İLAVELER", "İNDİRİMLER", "İndirime Esas Tutar", "Dönem Safi Kurum Kazancı" and "Genel Orana Tabi Matrah".',
    'Do NOT read the "Yurt İçi Asgari Kurumlar Vergisi" block here. Its Ticari Bilanço Karı and KKEG lines are a different part of the form and must stay empty in this call.',
    'A line printed as (-) is a deduction: copy the amount as printed (positive), the sign is handled by the system.'
  ],
  P3: [
    'Read only the "Yurt İçi Asgari Kurumlar Vergisi" block.',
    'Its own "Ticari Bilanço Karı" and "Kanunen Kabul Edilmeyen Giderler" lines belong to this part, not to the commercial profit section.',
    'Read the rate as printed (e.g. 10 or 10,00) without the % sign.'
  ],
  P4: [
    'Read only "VERGİ BİLDİRİMİ" and "MAHSUP EDİLECEK VERGİLER": the tax base, rate, calculated corporate tax, offsets (geçici vergi, tevkifat, other), payable or refundable corporate tax, stamp duty and the accrual total.',
    'Do not read the tax base of the commercial profit section here.'
  ],
  P5: [
    'Read "EK BİLGİLER": the carried-forward deduction, KKEG and loss amounts, and every Evet/Hayır question.',
    'For an Evet/Hayır question return value true for Evet (yes, marked X) and false for Hayır (no). Never return the words Evet or Hayır.'
  ],
  P6: [
    'This is the BALANCE SHEET (AKTİF and PASİF) with its DİPNOT.',
    'Every line is printed in TWO number columns: the FIRST column is the PREVIOUS year and the SECOND column is the CURRENT year. The column header is printed twice on the page: ignore the duplicate and keep reading first = previous, second = current.',
    'Lines marked (-) are printed with a minus sign or in a deduction row: store the amount as a POSITIVE number and set is_negative true.',
    'Read the summary lines (Dönen Varlıklar, Duran Varlıklar, AKTİF TOPLAMI, Kısa/Uzun Vadeli Yabancı Kaynaklar, Öz Kaynaklar, PASİF TOPLAMI) as well as the detail lines.'
  ],
  P7: [
    'This is the INCOME STATEMENT (GELİR TABLOSU) with its DİPNOT.',
    'Every line is printed in TWO number columns: the FIRST column is the PREVIOUS year and the SECOND column is the CURRENT year. The column header is printed twice: ignore the duplicate.',
    'Lines marked (-) are deductions: store the amount as a POSITIVE number and set is_negative true.'
  ],
  P8: [
    'Read the annex tables: the partners list, the foreign currency position table, the KKEG detail table and the beneficial owner text.',
    'KKEG detail amounts carry FOUR decimals: copy them exactly as printed, without rounding.',
    'Leave a table row empty (value "") when the row is not printed.'
  ]
};

export function kurumlarNotes(partId?: string | null): string[] {
  return (partId && KURUMLAR_NOTES[partId]) || [];
}