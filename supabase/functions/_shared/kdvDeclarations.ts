// Declaration boxes extracted from e-beyanname printouts.
// Codes, labels and section names follow the account plan shown in the app
// (1003A Muhtasar, 1015A KDV, 1.06.x / 1.07.x other declarations, 64 SGK,
// 1216105-1216107 provisional tax, 12190 Kurumlar).
// The user picks the declaration before upload, so extraction reads exactly
// these boxes instead of free-form extra fields.

export type DeclField = {
  code: string;
  label: string;
  group: string;
  value_type?: 'number' | 'text' | 'boolean';
};

export const KDV1_FIELDS: DeclField[] = [
  // İSTİSNA KAPSAMINA GİREN İŞLEMLER - the exemption table printed at the top of
  // the declaration. 6107 is the printed total of the exempt bases; 6171-6181 are
  // the per-exemption bases (matrah, not VAT).
  {
    code: '6107',
    label: 'İstisna Kapsamına Giren İşlemlere Ait Toplam Teslim ve Hizmet Tutarı - matrah',
    group: '1015A1.8'
  },
  { code: '6171', label: '301 - MAL İHRACATI', group: '1015A1.8' },
  { code: '6172', label: '302 - HİZMET İHRACATI', group: '1015A1.8' },
  { code: '6173', label: 'Teknoloji Geliştirme Bölgelerinde Yapılan İşlemler', group: '1015A1.8' },
  {
    code: '6174',
    label:
      'Transit ve Gümrük Antrepo Rejimleri ile Geçici Depolama ve Serbest Bölge Hükümlerinin Uygulandığı Malların Teslimi',
    group: '1015A1.8'
  },
  { code: '6175', label: '311 - Uluslararası Taşımacılık', group: '1015A1.8' },
  {
    code: '6176',
    label: '332 - İmalat Sanayiinde Kullanılmak Üzere Yapılan Yeni Makina ve Teçhizat Teslimlerinde İstisna',
    group: '1015A1.8'
  },
  { code: '6177', label: '338 - İmalatçıların Mal İhracatları [KDVGUT-(II/A-1.1.4.2)]', group: '1015A1.8' },
  {
    code: '6179',
    label: 'Metal, Plastik, Lastik, Kauçuk, Kağıt, Cam Hurda ve Atıklarının Teslimi',
    group: '1015A1.8'
  },
  { code: '6180', label: '350 - Diğerleri', group: '1015A1.8' },
  { code: '6181', label: '334 - Yabancılara Verilen Sağlık Hizmetlerinde İstisna', group: '1015A1.8' },
  { code: '1015A1.1.01', label: 'Hesaplanan KDV - 1%', group: '1015A1.1' },
  { code: '1015A1.1.02', label: 'Hesaplanan KDV - 8%', group: '1015A1.1' },
  { code: '1015A1.1.03', label: 'Hesaplanan KDV - 18%', group: '1015A1.1' },
  { code: '1015A1.1.04', label: "Daha Önce İndirim Konusu Yapılan KDV'nin İlavesi", group: '1015A1.1' },
  {
    code: '1015A1.1.05',
    label: 'Diğer Hesaplanan KDV - Amortismana Tabi Sabit Kıymet (Taşınmaz, Taşıt Araçları)',
    group: '1015A1.1'
  },
  {
    code: '1015A1.1.06',
    label: 'Diğer Hesaplanan KDV - Alınan Malların İadesi, Gerçekleşmeyen İşlemler',
    group: '1015A1.1'
  },
  { code: '1015A1.1.07', label: 'Diğer Hesaplanan KDV - DİĞERLERİ', group: '1015A1.1' },
  { code: '1015A1.1.08', label: 'Hesaplanan KDV - 20%', group: '1015A1.1' },
  { code: '1015A1.1.09', label: 'Hesaplanan KDV - 10%', group: '1015A1.1' },
  { code: '1015A1.2.01', label: 'Iade Edilebilir KDV', group: '1015A1.2' },
  { code: '1015A1.3.01', label: 'Tecil Edilebilir KDV', group: '1015A1.3' },
  { code: '1015A1.4.01', label: 'Önceki Dönemden Devreden İndirilecek KDV', group: '1015A1.4' },
  { code: '1015A1.4.02', label: 'Yurtiçi Alımlara İlişkin KDV - 1%', group: '1015A1.4' },
  { code: '1015A1.4.03', label: 'Yurtiçi Alımlara İlişkin KDV - 8%', group: '1015A1.4' },
  { code: '1015A1.4.04', label: 'Yurtiçi Alımlara İlişkin KDV - 18%', group: '1015A1.4' },
  {
    code: '1015A1.4.05',
    label: 'Satıştan İade Edilen, İşlemi Gerçekleşmeyen veya İşleminden Vazgeçilen Mal ve Hizmetler',
    group: '1015A1.4'
  },
  { code: '1015A1.4.06', label: 'Yurtiçi Alımlara İlişkin KDV - Diğer', group: '1015A1.4' },
  { code: '1015A1.4.07', label: 'İNDİRİM NEDENLERİ - Fatura çıkarma (-)', group: '1015A1.4' },
  { code: '1015A1.4.08', label: 'Yurtiçi Alımlara İlişkin KDV - 20%', group: '1015A1.4' },
  { code: '1015A1.4.09', label: 'Yurtiçi Alımlara İlişkin KDV - 10%', group: '1015A1.4' },
  { code: '1015A1.4.10', label: 'İNDİRİM NEDENLERİ - DEVİR (-)', group: '1015A1.4' },
  { code: '1015A1.4.11', label: 'Tecil Edilecek Katma Değer Vergisi', group: '1015A1.4' },
  { code: '1015A1.4.12', label: 'İNDİRİM NEDENLERİ - Fatura ekleme (-)', group: '1015A1.4' },
  { code: '1015A1.4.13', label: 'Sorumlu Sıfatıyla Beyan Edilerek Ödenen KDV', group: '1015A1.4' },
  { code: '1015A1.4.14', label: 'İthalde Ödenen KDV', group: '1015A1.4' },
  { code: '1015A1.5.1.01', label: '1084 - GECİKME FAİZ / KDV', group: '1015A1.5.1' },
  { code: '1015A1.5.1.02', label: '3074 - ÖZ.USLSZLK.C / KDV', group: '1015A1.5.1' },
  { code: '1015A1.5.1.06', label: '1030 - PİŞMAN. ZM. / KDV', group: '1015A1.5.1' },
  { code: '1015A1.5.2', label: 'KDV TAHAKKUK TOPLAM', group: '1015A1.5' },
  { code: '1015A1.5.3', label: '1048 - 5035S KDAMGAV / KDV', group: '1015A1.5' },
  { code: '1015A1.5.4', label: 'IPTAL KDV TAHAKKUK TOPLAM', group: '1015A1.5' },
  { code: '1015A1.6.01', label: 'KISMİ TEVKİFAT UYGULANAN İŞLEMLER - 2/10', group: '1015A1.6' },
  { code: '1015A1.6.02', label: 'KISMİ TEVKİFAT UYGULANAN İŞLEMLER - 4/10', group: '1015A1.6' },
  { code: '1015A1.6.03', label: 'KISMİ TEVKİFAT UYGULANAN İŞLEMLER - 7/10', group: '1015A1.6' },
  { code: '1015A1.6.04', label: 'KISMİ TEVKİFAT UYGULANAN İŞLEMLER - 9/10', group: '1015A1.6' },
  { code: '1015A1.6.05', label: 'KISMİ TEVKİFAT UYGULANAN İŞLEMLER - 5/10', group: '1015A1.6' },
  // KDV DÖNEM SONU KAPANIŞ - three printed closing lines, read by exact label.
  { code: '1015A1.7.01', label: 'Sonraki Döneme Devreden Katma Değer Vergisi', group: '1015A1.7' },
  { code: '1015A1.7.02', label: 'Devrolunan (Eski Mükellef)', group: '1015A1.7' },
  { code: '1015A1.7.03', label: 'Ödenmesi Gereken Katma Değer Vergisi', group: '1015A1.7' },
  // POS BİLGİLERİ - the card sales table printed at the end of the declaration.
  { code: '11111', label: 'POS BİLGİLERİ - Kredi Kartı ile Yapılan Satışlar Toplamı (KDV Dahil)', group: '11111' }
];

export const KDV2_FIELDS: DeclField[] = [
  { code: '12172', label: 'KDV 2 TAHAKKUK TOPLAMI', group: '1015A2' },
  { code: '12173', label: '1048 - 5035S KDAMGAV / KDV2', group: '12175' },
  { code: '121701', label: 'KDV2', group: '12175' },
  { code: '1217011', label: 'KDV2 - 1%', group: '121701' },
  { code: '1217012', label: 'KDV2 - 8%', group: '121701' },
  { code: '1217013', label: 'KDV2 - 18%', group: '121701' },
  { code: '1217014', label: 'KDV2 Tevkifat', group: '121701' },
  { code: '12170141', label: 'KDV2 Tevkifat Oranı 2/10', group: '1217014' },
  { code: '12170142', label: 'KDV2 Tevkifat Oranı 7/10', group: '1217014' },
  { code: '12170143', label: 'KDV2 Tevkifat Oranı 4/10', group: '1217014' },
  { code: '12170144', label: 'KDV2 Tevkifat Oranı 3/10', group: '1217014' },
  { code: '12170145', label: 'KDV2 Tevkifat Oranı 5/10', group: '1217014' },
  { code: '12170146', label: 'KDV2 Tevkifat Oranı 9/10', group: '1217014' },
  { code: '1217015', label: 'KDV2 - 20%', group: '121701' },
  { code: '1217016', label: 'KDV2 - 10%', group: '121701' },
  { code: '1015A2.5.1.03', label: '1030 - PİŞMAN. ZM. / KDV2', group: '12176' },
  { code: '1015A2.5.1.04', label: '3074 - ÖZ.USLSZLK.C / KDV2', group: '12176' },
  { code: '1015A2.5.1.05', label: '3080 - VER.ZİY.CEZ. / KDV2', group: '12176' },
  { code: '1015A2.5.1.06', label: '1084 - GECİKME FAİZ - KDV2', group: '12176' },
  { code: '12177', label: 'KDV 2 - ÖDEMEDİ / THK YOK', group: '12177' },
  { code: '11111', label: 'POS BİLGİLERİ', group: '11111' }
];

export const MUHTASAR_FIELDS: DeclField[] = [
  // Mükellef bilgileri: the SGK workplace registry number of the declaration.
  // It carries no tax amount; it links the declaration to its workplaces.
  { code: '1003A.0.SICIL', label: 'İşyeri Sicil No (SGK)', group: '1003A.0', value_type: 'text' },
  { code: '1003A.0.UNVAN', label: 'Ünvan', group: '1003A.0', value_type: 'text' },
  { code: '1003A.0.VKN', label: 'Vergi Kimlik No', group: '1003A.0', value_type: 'text' },
  { code: '1003A.1.01', label: '011-Asgari Ücretli (GVK Md. 94/1)', group: '1003A.1' },
  { code: '1003A.1.02', label: '012-Diğer Ücretler ile Ücret Sayılan Ödemeler (GVK Md. 94/1)', group: '1003A.1' },
  { code: '1003A.1.03', label: '013 - Kıdem Tazminatı', group: '1003A.1' },
  { code: '1003A.1.04', label: '014 - Huzur Hakkı', group: '1003A.1' },
  { code: '1003A.1.05', label: '015 - İhbar Tazminatı', group: '1003A.1' },
  { code: '1003A.1.06', label: '017 - 4691 Sayılı Kanun Kapsamı', group: '1003A.1' },
  {
    code: '1003A.1.07',
    label:
      '020 - 4691 sayılı kanun kapsamında çalışan işverenler/Muhtarlar/Elçiliklerde Çalışan Personel/GVK23/11 Kapsamında Çalışanlar/Diğer',
    group: '1003A.1'
  },
  { code: '1003A.1.08', label: '022 - Diğer Serbest Meslek Kazancı Ödemeleri (GVK Md. 94/2-b)', group: '1003A.1' },
  { code: '1003A.1.09', label: '041 - 70 inci Maddede Yazılı Mal ve Hakların Kiralanması Karşılığı', group: '1003A.1' },
  {
    code: '1003A.1.10',
    label: '279 - İnternet ortamında verilen reklam hizmetlerine ilişkin ödemeler (KVK Md. 30/1-d)',
    group: '1003A.1'
  },
  { code: '1003A.1.11', label: '281 - Gayrimaddi Hakların Satışı, Devir ve Temliki Karşılığında Ödenen', group: '1003A.1' },
  {
    code: '1003A.1.12',
    label:
      '145 - Esnaf Muaflığından Yararlananlara Mal ve Hizmet Alımları Karşılığında Yapılan Ödemeler (GVK Md. 94/13-a, c, d)',
    group: '1003A.1'
  },
  {
    code: '1003A.1.13',
    label:
      '280 - İnternet ortamında verilen reklam hizmetlerine aracılık edenlere yapılan ödemeler (KVK 30/1-d) - Kesinti Oranı: %15',
    group: '1003A.1'
  },
  { code: '1003A.1.14', label: '151 - DİĞERLERİ', group: '1003A.1' },
  { code: '1003A.1.99', label: '302-Damga Vergisi', group: '1003A.1' },
  {
    code: '1003A.2.1.01',
    label: 'Ücret Ödemeleri Üzerinden Yapılan Tevkifatın 4691 Say. Kanun Gereği Terkin Edilen Tutarı',
    group: '1003A.2.1'
  },
  { code: '1003A.2.1.02', label: '4447 Sayılı Kanunun Geçici 21. Maddesi Kapsamında Terkin Edilecek', group: '1003A.2.1' },
  {
    code: '1003A.2.1.03',
    label: 'Ücret Ödemeleri Üzerinden Yapılan Tevkifatın 5746 Say. Kanun Gereği Terkin Edilen Tutarı',
    group: '1003A.2.1'
  },
  {
    code: '1003A.2.1.04',
    label:
      'Ücret Ödemeleri Üzerinden Yapılan Teknoloji Geliştirme Bölgeleri Kanunu Kapsamında Terkin Edilen Tutarı',
    group: '1003A.2.1'
  },
  {
    code: '1003A.2.2.01',
    label: 'Asgari Geçim İndiriminden Doğan Mahsup Edilecek Gelir Vergisi',
    group: '1003A.2.2'
  },
  { code: '1003A.3.01', label: '1030 - PİŞMAN. ZM. / MUHTASAR', group: '1003A.3' },
  { code: '1003A.3.02', label: '1084 - GECİKME FAİZ / MUHTASAR', group: '1003A.3' },
  { code: '1003A.3.03', label: '3074 - ÖZ.USLSZLK.C / MUHTASAR', group: '1003A.3' },
  { code: '1003A.3.04', label: '3080 - VER.ZİY.CEZ. / MUHTASAR', group: '1003A.3' },
  { code: '1003A.4.01', label: '1048-5035 (TAHKKUK FİŞİ D.V) - MUHTASAR', group: '1003A.4' },
  { code: '1003A.4.02', label: '1046 - TEVK.DAMGA V', group: '1003A.4' },
  { code: '1003A.4.03', label: 'MUHTASAR TAHAKKUK TOPLAM', group: '1003A.4' },
  { code: '1003A.4.04', label: 'MUHTASAR THK YOK', group: '1003A.4' },
  { code: '1003A.4.05', label: 'IPTAL MUHTASAR TAHAKKUK TOPLAM', group: '1003A.4' },
  {
    code: '1003A.2.3.01',
    label: 'Tevkifata Tabi Ödemeler Üzerinden Hesaplanan Vergi Toplamı (Toplam Tevkifat)',
    group: '1003A.2.3'
  },
  { code: '1003A.2.3.02', label: 'Terkin Edilecek Vergi Tutarı', group: '1003A.2.3' },
  { code: '1003A.2.3.03', label: 'Terkin Sonrası Kalan Vergi Tutarı', group: '1003A.2.3' }
];

// 1.06.05 - DAMGA VERGİSİ BEYANNAMESİ
export const DAMGA_FIELDS: DeclField[] = [
  { code: '1.07.051', label: 'Kira Tutarı', group: '1.07.05' },
  { code: '1.06.051', label: '9047 TEK BAŞINA ALINABİLEN DAMGA VERGİSİ', group: '1.06.05' },
  { code: '1.06.052', label: '9047 DVER - TAHAKKUK TOPLAMI', group: '1.06.05' }
];

// 1.06.01 - KURUMLAR VERGİSİ MÜKELLEFLERİNDE MATRAH ARTIRIM BİLDİRİMİ (4510 KVMA)
export const KV_ARTIRIM_FIELDS: DeclField[] = [
  { code: '1.07.01.011', label: 'Hesaplama Esas Matrahı (TL)', group: '1.07.01' },
  {
    code: '1.06.01.011',
    label: 'HESPLANAN KURUMLAR VERGESI (TL) - VERGİ ORANI 15%',
    group: '1.06.01.01'
  },
  {
    code: '1.06.01.012',
    label: 'HESPLANAN KURUMLAR VERGESI (TL) - VERGİ ORANI 20%',
    group: '1.06.01.01'
  },
  { code: '1.06.01.02', label: '4510 KVMA - TAHAKKUK TOPLAMI', group: '1.06.01' }
];

// 1.06.02 - KDV ARTIRIM BİLDİRİMİ (4515 KDMA)
export const KDV_ARTIRIM_FIELDS: DeclField[] = [
  { code: '1.07.02.01', label: 'ARTIRMA ESAS TUTAR', group: '1.07.02' },
  { code: '1.07.02.011', label: 'Toplam Hesaplanan Vergi', group: '1.07.02.01' },
  { code: '1.07.02.012', label: 'Tecil Edebilir Vergi (-)', group: '1.07.02.01' },
  { code: '1.06.02.011', label: 'KDV ARTIRIM TUTARI - VERGİ ORANI 2%', group: '1.06.02.01' },
  { code: '1.06.02.012', label: 'KDV ARTIRIM TUTARI - VERGİ ORANI 2.5%', group: '1.06.02.01' },
  { code: '1.06.02.013', label: 'KDV ARTIRIM TUTARI - VERGİ ORANI 3%', group: '1.06.02.01' },
  { code: '1.06.02.02', label: '4515 KDMA - TAHAKKUK TOPLAMI', group: '1.06.02' }
];

// 1.06.03 - GERİ KAZANIM KATILIM PAYI BEYANNAMESİ (0058 GKKP)
export const GEKAP_FIELDS: DeclField[] = [
  { code: '1.06.03.1', label: 'MADENİ YAĞLAR', group: '1.06.03.01' },
  { code: '1.06.03.2', label: 'ELEKTRİKLİ VE ELEKTRONİK EŞYA', group: '1.06.03.01' },
  { code: '1.06.03.31', label: 'PLASTİK AMBALAJ (ÜCRETLİ VERİLEN POŞETLER HARİÇ)', group: '1.06.03.01' },
  { code: '1.06.03.32', label: 'KAĞIT - KARTON AMBALAJLARI', group: '1.06.03.01' },
  { code: '1.06.03.4', label: 'İLAÇ', group: '1.06.03.01' },
  { code: '1.06.03.5', label: 'PİL', group: '1.06.03.01' },
  { code: '1.06.03.6', label: 'AKÜMÜLATÖRLER', group: '1.06.03.01' },
  { code: '1.06.03.7', label: 'BİTKİSEL YAĞLAR', group: '1.06.03.01' },
  { code: '1.06.03.8', label: 'LASTİK', group: '1.06.03.01' },
  { code: '1.06.03.01', label: 'YURTİÇİ / İTHAL ÜRÜNLERE İLİŞKİN GEKAP', group: '1.06.03' },
  { code: '1.06.03.02', label: '0058 GKKP - TAHAKKUK TOPLAMI', group: '1.06.03' }
];

// 1.06.04 - STOK BEYANINDA BULUNACAK VERGİ SORUMLULARI İÇİN KDV BEYANNAMESİ (4520 KDVS)
export const STOK_BEYAN_FIELDS: DeclField[] = [
  { code: '1.07.04.01', label: 'TOPLAM RAYİÇ BEDELİ', group: '1.07.04' },
  {
    code: '1.07.04.011',
    label: 'TOPLAM RAYİÇ BEDELİ - TABİ OLDUĞU KDV ORANI 8%',
    group: '1.07.04.01'
  },
  {
    code: '1.06.04.011',
    label: 'ÖDENMESİ GEREKEN KDV - STOK BEYAN ORANI 4%',
    group: '1.06.04.01'
  },
  { code: '1.06.04.02', label: '4520 KDVS - TAHAKKUK TOPLAMI', group: '1.06.04' }
];

// 1.10 KURUMLAR VERGESİ (12190 KUR.V THK / 12191 KUR.V ÖDEMESİ)
export const KURUMLAR_FIELDS: DeclField[] = [
  { code: '1.21', label: '0010 KUR.V / ÖDENECEK OLAN', group: '1.2' },
  { code: '1.22', label: '1047 - DAMGA V / KUR.V', group: '1.2' },
  { code: '1.23', label: '1048 - 5035 SK DAMGAV / KUR.V', group: '1.2' },
  { code: '1.24', label: '3074 - ÖZ.USLSZLK.C / KUR.V', group: '1.2' },
  { code: '1.30', label: '1030 - PİŞMAN. ZM. / KUR.V', group: '1.2' },
  { code: '1.29', label: 'KUR.V TAHAKKUK TOPLAM', group: '1.2' },
  { code: '1.26', label: 'Ödenen Geçici Vergi', group: '12191' },
  { code: '1.27', label: 'Ödenmesi Gereken Kurumlar Vergisi', group: '12191' },
  { code: '1.28', label: 'Ödenmesi Gereken Ek Vergi', group: '12191' }
];

// GEÇİCİ VERGİ (1216105 KGV VERGİLER / 1216106 KGV İNDİRMLER / 1216107 KGV FAİZLER)
export const GECICI_VERGI_FIELDS: DeclField[] = [
  { code: '12180', label: 'Kanunen Kabul Edilmeyen Gider', group: '1216105' },
  { code: '12187', label: 'Mahsup Edilecek Geçmiş Yıl Zararları', group: '1216105' },
  { code: '12184', label: 'HESAPLANAN GEÇECİ VERGİ', group: '1216105' },
  { code: '012191', label: 'Önceki Dönemlerde Hesaplanan Geçici Vergi', group: '1216105' },
  { code: '012190', label: 'Ödenmeden Geçici Vergi', group: '1216105' },
  { code: '12188', label: '1047 - DAMGA V - GKV', group: '1216105' },
  { code: '12181', label: '1048 - 5035 SK DAMGAV / GKV', group: '1216105' },
  { code: '12186', label: 'GKV TAHAKKUK TOPLAM', group: '1216105' },
  { code: '12161061', label: 'TEKNOLOJİ GELİŞTİRME BÖLGELERİNDE ELDE EDİLEN KAZANÇLAR - YTÜ TEKNOPARK', group: '1216106' },
  { code: '12161062', label: 'AR-GE İndirimi (5746 s Kanun.Mad.3)', group: '1216106' },
  {
    code: '12161063',
    label: '4-KVK Geçici Mad. 14/1-b kapsamında vade sonunda oluşan kar payı ve faiz istisnası',
    group: '1216106'
  },
  {
    code: '12161064',
    label: '2-KVK Geçici Mad. 14/1-b kapsamında kur farkı kazanç istisnası',
    group: '1216106'
  },
  { code: '12161065', label: 'Diğer İndirimler ve İstisnalar', group: '1216106' },
  { code: '12161066', label: 'Mahsup Edilecek Tevkifat Tutarı', group: '1216106' },
  { code: '012193', label: '1086 - GZAM / GKV', group: '1216107' },
  { code: '12182', label: '1030 - PİŞMAN. ZM. / KUR.GV', group: '1216107' },
  { code: '12192', label: '3074 - ÖZ.USLSZLK.C / GKV', group: '1216107' }
];

// SGK (64 SGK) - Aylık Prim ve Hizmet Belgesi
export const SGK_FIELDS: DeclField[] = [
  { code: '635', label: 'PRİME ESAS KAZANÇ TUTARI', group: '637' },
  { code: '636', label: 'PRİME ESAS KAZANÇ TUTARI 5746', group: '637' },
  { code: '641', label: 'SGK TOPLAM PRİM', group: '650' },
  { code: '6411', label: 'SGK TOPLAM PRİM 5746', group: '650' },
  { code: '6410', label: 'SGK DAMGA VERGESI', group: '650' },
  { code: '644', label: 'İŞSİZLİK TUTARI', group: '650' },
  { code: '642', label: '27103 SAYILI KANUNDAN DOĞAN PRİM İNDİRİMİ', group: '1216101' },
  { code: '643', label: '05510 SAYILI KANUNDAN DOĞAN PRİM İNDİRİMİ', group: '1216101' },
  { code: '645', label: '27103 SAYILI KANUNDAN DOĞAN İŞSİZLİK İNDİRİMİ', group: '1216101' },
  { code: '646', label: '4857 SAYILI KANUNDAN DOĞAN PRİM İNDİRİMİ %100', group: '1216101' },
  { code: '647', label: '05746 SAYILI KANUNDAN DOĞAN PRİM İNDİRİMİ', group: '1216101' },
  { code: '648', label: '06111 SAYILI KANUNDAN DOĞAN PRİM İNDİRİM', group: '1216101' },
  { code: '649', label: 'SGK TAHAKKUK TOPLAMI', group: '64' },
  { code: '650', label: 'SGK VERGİLER', group: '64' }
];

const DECLARATIONS: Record<string, DeclField[]> = {
  kdv1_declaration: KDV1_FIELDS,
  kdv2_declaration: KDV2_FIELDS,
  muhtasar_declaration: MUHTASAR_FIELDS,
  damga_declaration: DAMGA_FIELDS,
  kv_artirim_declaration: KV_ARTIRIM_FIELDS,
  kdv_artirim_declaration: KDV_ARTIRIM_FIELDS,
  gekap_declaration: GEKAP_FIELDS,
  stok_beyan_declaration: STOK_BEYAN_FIELDS,
  kurumlar_declaration: KURUMLAR_FIELDS,
  gecici_vergi_declaration: GECICI_VERGI_FIELDS,
  sgk_declaration: SGK_FIELDS
};

export const FORCED_TYPES = Object.keys(DECLARATIONS);

export const FORCED_LABELS: Record<string, string> = {
  kdv1_declaration: 'KDV 1 Beyannamesi (1015A1 - KDV 1 declaration)',
  kdv2_declaration: 'KDV 2 Beyannamesi (1015A2 - KDV 2 declaration)',
  muhtasar_declaration: 'Muhtasar Beyannamesi (1003A - withholding declaration)',
  damga_declaration: 'Damga Vergisi Beyannamesi (1.06.05 - stamp tax declaration)',
  kv_artirim_declaration: 'Kurumlar Vergisi Matrah Artırım Bildirimi (1.06.01 / 4510 KVMA)',
  kdv_artirim_declaration: 'KDV Artırım Bildirimi (1.06.02 / 4515 KDMA)',
  gekap_declaration: 'Geri Kazanım Katılım Payı Beyannamesi (1.06.03 / 0058 GKKP)',
  stok_beyan_declaration: 'Stok Beyanı KDV Beyannamesi (1.06.04 / 4520 KDVS)',
  kurumlar_declaration: 'Kurumlar Vergisi Beyannamesi (1.10 / 12190 KUR.V THK)',
  gecici_vergi_declaration: 'Geçici Vergi Beyannamesi (1216105 / 1216106 / 1216107)',
  sgk_declaration: 'Aylık Prim ve Hizmet Belgesi (64 SGK)'
};

// Which standard amount fields each declaration fills from its boxes.
export const AMOUNT_RULES: Record<string, string[]> = {
  kdv1_declaration: [
    '- kdv_amount = the sum of the Hesaplanan KDV boxes 1015A1.1.01, 1015A1.1.02, 1015A1.1.03, 1015A1.1.04, 1015A1.1.05, 1015A1.1.06, 1015A1.1.07, 1015A1.1.08 and 1015A1.1.09.',
    '- total_amount = 1015A1.5.2 KDV Tahakkuk Toplam.'
  ],
  kdv2_declaration: [
    '- kdv_amount = 121701 KDV2 Toplamı, or the sum of 1217011, 1217012, 1217013, 1217014, 1217015 and 1217016 when that total is not printed.',
    '- total_amount = 12172 KDV 2 Tahakkuk Toplamı.'
  ],
  muhtasar_declaration: [
    '- stopaj_amount = the sum of the MUHTASAR VERGİLER boxes 1003A.1.01 to 1003A.1.14 (excluding the Damga Vergisi box 1003A.1.99).',
    '- total_amount = 1003A.4.03 Muhtasar Tahakkuk Toplam.',
    '- kdv_amount = 0.'
  ],
  damga_declaration: [
    '- net_amount = 1.07.051 Kira Tutarı.',
    '- total_amount = 1.06.052 9047 DVER Tahakkuk Toplam.',
    '- kdv_amount = 0, stopaj_amount = 0.'
  ],
  kv_artirim_declaration: [
    '- net_amount = 1.07.01.011 Hesaplama Esas Matrahı.',
    '- total_amount = 1.06.01.02 4510 KVMA Tahakkuk Toplam.',
    '- kdv_amount = 0, stopaj_amount = 0.'
  ],
  kdv_artirim_declaration: [
    '- net_amount = 1.07.02.01 Artırma Esas Tutar.',
    '- total_amount = 1.06.02.02 4515 KDMA Tahakkuk Toplam.',
    '- kdv_amount = the sum of 1.06.02.011, 1.06.02.012 and 1.06.02.013, stopaj_amount = 0.'
  ],
  gekap_declaration: [
    '- net_amount = 1.06.03.01 Yurtiçi / İthal Ürünlere İlişkin GEKAP.',
    '- total_amount = 1.06.03.02 0058 GKKP Tahakkuk Toplam.',
    '- kdv_amount = 0, stopaj_amount = 0.'
  ],
  stok_beyan_declaration: [
    '- net_amount = 1.07.04.01 Toplam Rayiç Bedeli.',
    '- kdv_amount = 1.06.04.011 Ödenmesi Gereken KDV (stok beyan oranı 4%).',
    '- total_amount = 1.06.04.02 4520 KDVS Tahakkuk Toplam, stopaj_amount = 0.'
  ],
  kurumlar_declaration: [
    '- net_amount = 1.26 Ödenen Geçici Vergi ile 1.27 Ödenmesi Gereken Kurumlar Vergisi toplamı (kurumlar vergisi matrahı yoksa 0).',
    '- total_amount = 1.29 KUR.V TAHAKKUK TOPLAM.',
    '- kdv_amount = 0, stopaj_amount = 0.'
  ],
  gecici_vergi_declaration: [
    '- net_amount = 12184 Hesaplanan Geçici Vergi.',
    '- total_amount = 12186 GKV TAHAKKUK TOPLAM.',
    '- kdv_amount = 0, stopaj_amount = 0.'
  ],
  sgk_declaration: [
    '- net_amount = 637 Prime Esas Kazanç boxes (635 and 636).',
    '- stopaj_amount = the sum of the SGK İNDİRİMLER boxes 642, 643, 645, 646, 647 and 648.',
    '- total_amount = 649 SGK TAHAKKUK TOPLAMI (or 650 SGK VERGİLER when that total is not printed).',
    '- kdv_amount = 0.'
  ]
};

export function declarationFieldsFor(docType: string): DeclField[] {
  return DECLARATIONS[docType] || [];
}