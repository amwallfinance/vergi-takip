// Declarations the user can pre-select before upload, plus the section titles of
// the boxes extracted for them. Section titles follow the account plan of the
// e-beyanname system. The boxes themselves arrive with the document record
// (code, label, group, value).

export const DECLARATION_DOC_TYPES = [
  "kdv1_declaration",
  "kdv2_declaration",
  "muhtasar_declaration",
  "damga_declaration",
  "kv_artirim_declaration",
  "kdv_artirim_declaration",
  "gekap_declaration",
  "stok_beyan_declaration",
  "kurumlar_declaration",
  "gecici_vergi_declaration",
  "sgk_declaration",
];

export function isDeclarationDoc(docType) {
  return DECLARATION_DOC_TYPES.includes(docType);
}

const G = (ar, tr, en) => ({ ar, tr, en });

export const DECLARATION_GROUPS = {
  // GİB tahakkuk fişi (Maliye Bakanlığı)
  "GIB.BASLIK": G("بيانات قسيمة الاستحقاق", "Tahakkuk Fişi Bilgileri", "Accrual slip header"),
  "GIB.TOPLAM": G("إجمالي المستحق", "Toplam Ödenecek", "Total due"),
  // 1015A1 - KDV 1
  "1015A1.1": G("القيمة المضافة المحسوبة", "Hesaplanan Katma Değer Vergisi", "Calculated VAT"),
  "1015A1.2": G("المعاملات المعفاة كلياً", "TAM İSTİSNA KAPSAMINA GİREN İŞLEMLER", "Fully exempt transactions"),
  "1015A1.3": G("إقرار التوريدات بالتصدير", "İHRAÇ KAYDIYLA TESLİMLERE AİT BİLDİRİM", "Export-registered deliveries"),
  "1015A1.4": G("خصومات القيمة المضافة", "Katma Değer Vergisi İndirimleri", "VAT deductions"),
  "1015A1.5": G("استحقاق KDV 1", "KDV 1 TAHAKKUK", "KDV 1 accrual"),
  "1015A1.5.1": G("فوائد KDV", "KDV FAİZLER", "KDV interest"),
  "1015A1.6": G("المعاملات الخاضعة للاستقطاع الجزئي", "KISMİ TEVKİFAT UYGULANAN İŞLEMLER (-)", "Partial withholding"),
  "1015A1.7": G("إقفال نهاية الفترة", "KDV DÖNEM SONU KAPANIŞ", "Period closing"),
  "1015A1.8": G("المعاملات المعفاة جزئياً", "KISMİ İSTİSNA KAPSAMINA GİREN İŞLEMLER", "Partially exempt transactions"),
  // 1015A2 - KDV 2
  "1015A2": G("إقرار KDV 2", "KDV 2 - Beyannamesi", "KDV 2 declaration"),
  "12175": G("ضرائب KDV 2", "KDV 2 VERGİLER", "KDV 2 taxes"),
  "121701": G("KDV2", "KDV2", "KDV2"),
  "1217014": G("استقطاع KDV2", "KDV2 Tevkifat", "KDV2 withholding"),
  "12176": G("فوائد KDV 2", "KDV 2 FAİZLER", "KDV 2 interest"),
  "12177": G("غير مدفوع / بلا استحقاق", "KDV 2 - ÖDEMEDİ / THK YOK", "Unpaid / no accrual"),
  "11111": G("بيانات POS", "POS BİLGİLERİ", "POS information"),
  // 1003A - Muhtasar
  "1003A.0": G("معلومات المكلف", "MÜKELLEF BİLGİLERİ", "Taxpayer details"),
  "1003A.1": G("ضرائب المختصر", "MUHTASAR VERGİLER", "Withholding taxes"),
  "1003A.2.1": G("الاستقطاع", "Tevkifat", "Withholding cancelled"),
  "1003A.2.2": G("الخصم", "Mahsup", "Offset"),
  "1003A.2.3": G("المتبقي بعد الإلغاء", "TERKİN SONRASI KALAN", "Remaining after terkin"),
  "1003A.3": G("فوائد وغرامات المختصر", "MUHTASAR FAİZLER", "Withholding interest"),
  "1003A.4": G("استحقاق المختصر", "Muhtasar Tahakkuk", "Withholding accrual"),
  // 1.06.05 - Damga Vergisi
  "1.07.05": G("مطرح ضريبة الدمغة", "MATRAH - DİĞER DAMGA VERGESİ", "Stamp tax base"),
  "1.06.05": G("إقرار ضريبة الدمغة", "DAMGA VERGİSİ BEYANNAMESİ", "Stamp tax declaration"),
  // 1.06.01 - KV Matrah Artırımı
  "1.07.01": G("مطرح الزيادة - ضريبة الشركات", "MATRAH - KURUMLAR VERGİSİ MATRAH ARTIRIMI", "Corporate tax base increase"),
  "1.06.01.01": G("ضريبة الشركات المحسوبة", "HESAPLANAN KURUMLAR VERGESİ", "Calculated corporate tax"),
  "1.06.01": G("بيان زيادة مطرح ضريبة الشركات", "KURUMLAR VERGİSİ MATRAH ARTIRIM BİLDİRİMİ", "Corporate base increase notification"),
  // 1.06.02 - KDV Artırımı
  "1.07.02": G("مطرح الزيادة - KDV", "MATRAH - KDV ARTIRIM BİLDİRİMİ", "VAT base increase"),
  "1.07.02.01": G("أساس الزيادة", "ARTIRMA ESAS TUTAR", "Increase base amount"),
  "1.06.02.01": G("مبلغ زيادة KDV", "KDV ARTIRIM TUTARI", "VAT increase amount"),
  "1.06.02": G("بيان زيادة KDV", "KDV ARTIRIM BİLDİRİMİ", "VAT base increase notification"),
  // 1.06.03 - GEKAP
  "1.06.03.01": G("منتجات محلية / مستوردة - GEKAP", "YURTİÇİ / İTHAL ÜRÜNLERE İLİŞKİN GEKAP", "Domestic / imported GEKAP"),
  "1.06.03": G("إقرار مساهمة إعادة التدوير", "GERİ KAZANIM KATILIM PAYI BEYANNAMESİ", "Recycling contribution declaration"),
  // 1.06.04 - Stok Beyanı
  "1.07.04": G("مطرح بيان المخزون", "MATRAH - STOK BEYANI", "Stock declaration base"),
  "1.07.04.01": G("إجمالي القيمة السوقية", "TOPLAM RAYİÇ BEDELİ", "Total fair value"),
  "1.06.04.01": G("الضريبة المستحقة", "ÖDENMESİ GEREKEN KDV", "VAT payable"),
  "1.06.04": G("إقرار KDV لبيان المخزون", "STOK BEYANINDA BULUNACAK VERGİ SORUMLULARI İÇİN KDV BEYANNAMESİ", "Stock declaration VAT return"),
  // 1.2 / 12191 - Kurumlar Vergisi
  "1.2": G("ضرائب الشركات", "KUR.V VERGİLER", "Corporate taxes"),
  "12191": G("دفعة ضريبة الشركات", "KUR.V ÖDEMESİ", "Corporate tax payment"),
  // 1216105-1216107 - Geçici Vergi
  "1216105": G("ضرائب الضريبة المؤقتة", "KGV VERGİLER", "Provisional tax"),
  "1216106": G("تخفيضات الضريبة المؤقتة", "KGV İNDİRİMLER", "Provisional tax deductions"),
  "1216107": G("فوائد الضريبة المؤقتة", "KGV FAİZLER", "Provisional tax interest"),
  // 64 - SGK
  "637": G("أسس الاشتراك", "SGK MATRAHLAR", "SGK bases"),
  "650": G("ضرائب SGK", "SGK VERGİLER", "SGK taxes"),
  "1216101": G("تخفيضات SGK", "SGK İNDİRİMLER", "SGK reductions"),
  "64": G("استحقاق SGK", "SGK", "SGK"),
  // SGK: insured service list and premium accrual slip.
  "HZM.BASLIK": G("ترويسة قائمة الخدمة", "Hizmet Listesi Başlığı", "Service list header"),
  "HZM.TOPLAM": G("إجماليات محسوبة", "Hesaplanan Toplamlar", "Calculated totals"),
  "SGK.BASLIK": G("ترويسة قسيمة الاستحقاق", "Tahakkuk Fişi Başlığı", "Accrual slip header"),
  "SGK.PRIM": G("أسطر الأقساط", "Prim Satırları", "Premium lines"),
  "SGK.TOPLAM": G("إجماليات القسيمة", "Tahakkuk Toplamları", "Accrual totals"),
  // POS report (monthly card sales of one bank).
  "POS.BASLIK": G("بيانات نقاط البيع", "POS Raporu Bilgileri", "POS report header"),
  "POS.TOPLAM": G("إجمالي مبيعات البطاقات", "Toplam Kart Satışı", "Total card sales"),
  // KURUMLAR (form 1010 / template KURUMLAR_28) is read in eight parts.
  P1: G("ترويسة الإقرار", "Beyanname Başlığı", "Return header"),
  P2: G("الربح التجاري والمطرح", "Ticari Kazanç ve Matrah", "Commercial profit & base"),
  P3: G("الحد الأدنى لضريبة الشركات المحلية", "Yurt İçi Asgari Kurumlar Vergisi", "Domestic minimum corporate tax"),
  P4: G("إعلان الضريبة والخصومات", "Vergi Bildirimi ve Mahsuplar", "Tax declaration & offsets"),
  P5: G("معلومات إضافية", "Ek Bilgiler", "Additional information"),
  P6: G("الميزانية (أصول / خصوم)", "Bilanço (Aktif / Pasif)", "Balance sheet"),
  P7: G("قائمة الدخل", "Gelir Tablosu", "Income statement"),
  P8: G("الجداول الملحقة", "Ek Tablolar", "Annex tables"),
};

// The corporate tax return is extracted in eight separate LLM calls.
export const KURUMLAR_PART_IDS = ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8"];

// Options of the "upload type" selector, in the order the user works through them.
export const UPLOAD_DECLARATIONS = [
  "kdv1_declaration",
  "kdv2_declaration",
  "muhtasar_declaration",
  "damga_declaration",
  "kurumlar_declaration",
  "gecici_vergi_declaration",
  "sgk_declaration",
  "kv_artirim_declaration",
  "kdv_artirim_declaration",
  "stok_beyan_declaration",
  "gekap_declaration",
];

// Group the stored boxes in extraction order, keeping empty values visible.
export function groupDeclarations(items = []) {
  const groups = [];
  const byKey = new Map();
  items.forEach((item) => {
    const key = item.group || "other";
    if (!byKey.has(key)) {
      const group = { key, items: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    byKey.get(key).items.push(item);
  });
  // KDV 1: the exemption table (1015A1.8) is shown right after the fully exempt
  // section (1015A1.2), whatever order the boxes were stored in.
  const after = (moved, anchor) => {
    const from = groups.findIndex((g) => g.key === moved);
    if (from === -1 || !byKey.has(anchor)) return;
    const [group] = groups.splice(from, 1);
    groups.splice(groups.findIndex((g) => g.key === anchor) + 1, 0, group);
  };
  after("1015A1.8", "1015A1.2");
  return groups;
}

export function groupTitle(key, lang) {
  const g = DECLARATION_GROUPS[key];
  return g ? g[lang] || g.en : key;
}