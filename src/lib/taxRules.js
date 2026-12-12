// Deterministic audit rules. Nothing here calls AI: every check is plain
// arithmetic on the values a human sees on the review screen.
import { parseAmount } from "@/lib/format";
import { gibRows, gibTotals } from "@/lib/gib";
import { fieldMap, kdv1Values, muhsgkValues, geciciValues } from "@/lib/reportFields";
import {
  amountOf,
  hizmetRows,
  hizmetTotals,
  minimumDailyWage,
  muhsgkRows,
  num,
  premiumLines,
  tahakkukTotals,
} from "@/lib/sgk";

const TOLERANCE = 0.05;

const readNum = (field) => {
  if (!field) return null;
  const raw = field.value;
  if (raw === null || raw === undefined || String(raw).trim() === "") return null;
  const n = parseAmount(raw);
  return Number.isFinite(n) ? n : null;
};

const byCode = (fields = []) => {
  const map = new Map();
  fields.forEach((f) => map.set(f.code, f));
  return map;
};

const sumOf = (fields, group, skipNegativeMarked = true) =>
  fields
    .filter((f) => f.group === group)
    .filter((f) => !(skipNegativeMarked && /\(-\)/.test(f.label || "")))
    .reduce((acc, f) => {
      const n = readNum(f);
      return acc + (n || 0);
    }, 0);

const printed = (fields, group) => fields.some((f) => f.group === group && readNum(f) !== null);

// ---- Kurumlar Vergisi (form 1010 / KURUMLAR_28) -----------------------------
// Values are read by part + label code; a line printed with (-) is stored
// positive with is_negative, so the sign is applied here.
const kNum = (fields, code) => {
  const field = byCode(fields).get(code);
  const n = readNum(field);
  if (n === null) return null;
  return field.is_negative ? -Math.abs(n) : n;
};

const kSum = (...values) => (values.some((v) => v === null) ? null : values.reduce((a, b) => a + b, 0));

// A blank line of the statement is a real zero (the form leaves it empty).
const kOr0 = (fields, code) => kNum(fields, code) ?? 0;

// Equity is either printed or implied by the balance sheet total.
const kEquity = (fields, col) => {
  const printedEquity = kNum(fields, `KUR.P6.OZ_KAYNAKLAR_TOPLAM.${col}`);
  if (printedEquity !== null) return printedEquity;
  const pasif = kNum(fields, `KUR.P6.PASIF_TOPLAM.${col}`);
  const kisa = kNum(fields, `KUR.P6.KISA_VADELI_YABANCI_KAYNAKLAR.${col}`);
  if (pasif === null || kisa === null) return null;
  const uzun = kNum(fields, `KUR.P6.UZUN_VADELI_YABANCI_KAYNAKLAR.${col}`) ?? 0;
  return pasif - kisa - uzun;
};

const KUR_COLS = [
  { key: "CUR", label: "cari yıl" },
  { key: "PREV", label: "önceki yıl" }
];

const tl = (n) => `${n.toFixed(2)} TL`;

// The matrah printed in a declaration, when it carries one.
const matrahOf = (fields = []) => {
  const field = fields.find(
    (item) => /matrah/i.test(item.label || "") && !/mahsup|zarar|oran/i.test(item.label || "")
  );
  if (!field || field.value === "" || field.value === null || field.value === undefined) return null;
  const n = parseAmount(field.value);
  return Number.isFinite(n) ? n : null;
};

// A GİB slip row of one type (KDV, STPJ, KGV …).
const gibRow = (lines, tur) => gibRows(lines).find((row) => row.tur === tur) || null;

// ---- SGK helpers ------------------------------------------------------------
const monthLength = (doc) => {
  const year = Number(doc?.period_year);
  const month = Number(doc?.period_month);
  if (!year || !month) return 0;
  return new Date(year, month, 0).getDate();
};

const relatedOf = (related, docType) => (related || []).filter((item) => item.doc?.doc_type === docType);

// The rate record in force on the declaration period.
const sgkRateFor = (rates, doc) => {
  const list = (rates || []).filter((rate) => rate.valid_from);
  if (!list.length) return null;
  const year = Number(doc?.period_year);
  const month = Number(doc?.period_month) || 1;
  const at = `${year}-${String(month).padStart(2, "0")}-01`;
  const inForce = list
    .filter((rate) => String(rate.valid_from) <= at && (!rate.valid_to || String(rate.valid_to) >= at))
    .sort((a, b) => String(b.valid_from).localeCompare(String(a.valid_from)));
  return inForce[0] || list[0];
};

const KDV_TOTAL = "1015A1.5.2";
// The three closing lines of KDV 1, read from their own printed labels.
const KDV_CARRIED = "1015A1.7.01"; // Sonraki Döneme Devreden Katma Değer Vergisi
const KDV_PAYABLE_VAT = "1015A1.7.03"; // Ödenmesi Gereken Katma Değer Vergisi
const KDV_PREV_CARRIED = "1015A1.4.01"; // Önceki Dönemden Devreden İndirilecek KDV
const KDV1_PURCHASE_SUBTOTAL = "1015A1.4.06"; // Yurtiçi Alımlara İlişkin KDV - Diğer (printed subtotal)
const KDV1_RATE_BOXES = ["1015A1.4.02", "1015A1.4.03", "1015A1.4.04", "1015A1.4.08", "1015A1.4.09"];
const KDV1_OTHER_DEDUCTIONS = ["1015A1.4.05", "1015A1.4.11", "1015A1.4.13", "1015A1.4.14"];
const KDV1_CARD_SALES = "11111"; // POS BİLGİLERİ - kart satışı toplamı (KDV dahil)

// "İndirimler Toplamı" as printed on KDV 1: the previous period carried in, the
// Yurtiçi Alımlara İlişkin KDV subtotal (its own box, or the rate boxes when that
// subtotal is not printed), plus the remaining deduction lines. The rate boxes are
// already inside the subtotal, so they are never added twice.
function kdv1DeductionTotal(fields) {
  const read = (code) => readNum(byCode(fields).get(code));
  const carriedIn = read(KDV_PREV_CARRIED);
  const subtotal = read(KDV1_PURCHASE_SUBTOTAL);
  const rates = KDV1_RATE_BOXES.map(read).filter((value) => value !== null);
  const others = KDV1_OTHER_DEDUCTIONS.map(read).filter((value) => value !== null);
  if (carriedIn === null && subtotal === null && !rates.length && !others.length) return null;
  const purchase = subtotal !== null ? subtotal : rates.reduce((a, b) => a + b, 0);
  return (carriedIn || 0) + purchase + others.reduce((a, b) => a + b, 0);
}

export const RULES = [
  {
    code: "R001",
    phase: "draft",
    severity: "warn",
    docTypes: "ALL",
    title_tr: "Okunan değer ile basılı metin uyuşmuyor",
    description_tr: "Değer, belgedeki yazılı metinden yeniden hesaplandığında farklı çıkıyor (olası okuma hatası).",
    run: ({ fields }) => {
      const out = [];
      fields.forEach((f) => {
        if (!f.raw_text || f.value === "" || f.value === null) return;
        const a = readNum(f);
        const b = parseAmount(f.raw_text);
        if (a === null || !Number.isFinite(b)) return;
        if (Math.abs(a - b) > TOLERANCE) {
          out.push({
            field_code: f.code,
            message_tr: `Değer "${f.value}", belgedeki metin "${f.raw_text}". Fark: ${(a - b).toFixed(2)} TL.`
          });
        }
      });
      return out;
    }
  },
  {
    code: "R002",
    phase: "draft",
    severity: "error",
    docTypes: ["KDV1", "KDV2", "MUHSGK", "KURUM_GECICI", "GELIR_GECICI", "KURUMLAR", "GELIR", "DAMGA"],
    title_tr: "Hesaplanan vergi negatif olamaz",
    description_tr: "Hesaplanan vergi kutularında negatif tutar bulunamaz.",
    run: ({ fields }) => {
      const out = [];
      fields
        .filter((f) => /hesaplanan/i.test(f.label || "") || f.group === "1015A1.1")
        .forEach((f) => {
          const n = readNum(f);
          if (n !== null && n < 0) out.push({ field_code: f.code, message_tr: `Negatif tutar: ${f.value}` });
        });
      return out;
    }
  },
  {
    code: "R003",
    phase: "draft",
    severity: "warn",
    docTypes: "ALL",
    title_tr: "Düşük güvenli okuma",
    description_tr: "Bu kutu 0,5'in altında güvenle okundu; değeri belgeden doğrulayın.",
    run: ({ fields }) => {
      const out = [];
      fields.forEach((f) => {
        const conf = Number(f.confidence);
        if (f.value !== "" && Number.isFinite(conf) && conf > 0 && conf < 0.5) {
          out.push({ field_code: f.code, message_tr: `Okuma güveni %${Math.round(conf * 100)}.` });
        }
      });
      return out;
    }
  },
  {
    code: "R004",
    phase: "draft",
    severity: "warn",
    docTypes: ["KDV1"],
    title_tr: "KDV hesap kontrolü",
    description_tr: "Hesaplanan KDV - indirimler toplamı, tahakkuk toplamı ile uyuşmuyor.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const hesaplanan = sumOf(fields, "1015A1.1");
      const indirimler = kdv1DeductionTotal(fields);
      const total = readNum(byCode(fields).get(KDV_TOTAL));

      if (!printed(fields, "1015A1.1") || indirimler === null) return [];

      const net = hesaplanan - indirimler;
      if (net > tol && total !== null && Math.abs(net - total) > tol) {
        return [
          {
            field_code: KDV_TOTAL,
            message_tr: `Hesaplanan (${hesaplanan.toFixed(2)}) - indirimler (${indirimler.toFixed(
              2
            )}) = ${net.toFixed(2)} TL, ancak tahakkuk toplamı ${total.toFixed(2)} TL.`
          }
        ];
      }
      return [];
    }
  },
  {
    code: "R12",
    phase: "draft",
    severity: "warn",
    docTypes: ["KDV1"],
    title_tr: "Devreden / ödenmesi gereken KDV okunan değerle uyuşmuyor",
    description_tr:
      "Kontrol formülü: İndirimler toplamı - Toplam Katma Değer Vergisi. Sonuç 0 veya pozitifse sonraki döneme devreden KDV bu tutardır ve ödenmesi gereken KDV 0'dır; negatifse ödenmesi gereken KDV farkın mutlak değeridir ve devreden KDV 0'dır. Okunan değer farklıysa kutu yanlış okunmuş olabilir.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const indirimler = kdv1DeductionTotal(fields);
      if (!printed(fields, "1015A1.1") || indirimler === null) return [];
      const toplamKdv = sumOf(fields, "1015A1.1");
      const result = indirimler - toplamKdv;
      const expectedCarried = result >= 0 ? result : 0;
      const expectedPayable = result < 0 ? -result : 0;

      const read = (code) => readNum(byCode(fields).get(code));
      const carriedOut = read(KDV_CARRIED);
      const payableVat = read(KDV_PAYABLE_VAT) ?? read(KDV_TOTAL);
      const basis = `indirimler ${tl(indirimler)} - toplam KDV ${tl(toplamKdv)}`;
      const hint = "Olası okuma hatası: değeri belgeden doğrulayın veya kutuyu yeniden okuyun.";
      const out = [];

      if (carriedOut === null) {
        if (expectedCarried > tol) {
          out.push({
            field_code: KDV_CARRIED,
            message_tr: `Sonraki döneme devreden KDV okunamadı; ${basis} = ${tl(expectedCarried)}. ${hint}`
          });
        }
      } else if (Math.abs(carriedOut - expectedCarried) > tol) {
        out.push({
          field_code: KDV_CARRIED,
          message_tr: `Okunan devreden KDV ${tl(carriedOut)}; ${basis} = ${tl(expectedCarried)}. Fark: ${tl(
            carriedOut - expectedCarried
          )}. ${hint}`
        });
      }

      if (payableVat !== null && Math.abs(payableVat - expectedPayable) > tol) {
        out.push({
          field_code: KDV_PAYABLE_VAT,
          message_tr: `Okunan ödenmesi gereken KDV ${tl(payableVat)}; beklenen ${tl(
            expectedPayable
          )} (${basis}). Fark: ${tl(payableVat - expectedPayable)}. ${hint}`
        });
      }

      return out;
    }
  },
  {
    code: "M001",
    phase: "draft",
    severity: "error",
    docTypes: "ALL",
    title_tr: "Belge bir şirketle eşleşmedi",
    description_tr: "Vergi numarası kayıtlı şirketlerin hiçbiriyle eşleşmiyor; şirket seçilmeden onaylanamaz.",
    run: ({ company }) => (company ? [] : [{ message_tr: "VKN eşleşmesi yok. Şirketi seçin veya yeni şirket oluşturun." }])
  },
  {
    code: "M002",
    phase: "draft",
    severity: "warn",
    docTypes: "ALL",
    title_tr: "Şirket pasif durumda",
    description_tr: "Bu şirket pasif olarak işaretlenmiş.",
    run: ({ company }) =>
      company && company.status === "passive" ? [{ message_tr: `${company.name} pasif durumda.` }] : []
  },
  {
    code: "M003",
    phase: "draft",
    severity: "error",
    docTypes: "ALL",
    title_tr: "VKN uyuşmuyor",
    description_tr: "Belgedeki vergi numarası seçili şirketin VKN'si ile aynı değil.",
    run: ({ doc, company }) => {
      const digits = (v) => String(v || "").replace(/\D/g, "");
      if (!company || !doc.company_vkn) return [];
      return digits(doc.company_vkn) === digits(company.vkn)
        ? []
        : [{ message_tr: `Belge VKN: ${doc.company_vkn} · Şirket VKN: ${company.vkn || "yok"}` }];
    }
  },
  {
    code: "M17",
    phase: "draft",
    severity: "error",
    docTypes: ["MUHSGK"],
    title_tr: "Terkin sonrası kalan vergi uyuşmuyor",
    description_tr:
      "Terkin sonrası kalan vergi tutarı, toplam tevkifat eksi terkin edilen tutara eşit olmalıdır.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const total = kNum(fields, "1003A.2.3.01");
      const terkin = kNum(fields, "1003A.2.3.02");
      const after = kNum(fields, "1003A.2.3.03");
      if (total === null || terkin === null || after === null) return [];
      const expected = total - terkin;
      if (Math.abs(expected - after) <= tol) return [];
      return [
        {
          field_code: "1003A.2.3.03",
          message_tr: `Terkin sonrası kalan vergi ${tl(after)}, hesaplanan ${tl(expected)}. Fark: ${tl(after - expected)}.`
        }
      ];
    }
  },
  {
    code: "T01",
    phase: "draft",
    severity: "error",
    docTypes: ["SGK_TAHAKKUK"],
    title_tr: "Prim satırı PEK × oran ile uyuşmuyor",
    description_tr: "Her prim satırında prim = PEK × oran / 100 olmalıdır (SGK satır bazında yuvarlar, 1 TL tolerans).",
    run: ({ fields }) => {
      const out = [];
      premiumLines(fields).forEach((line) => {
        if (line.pek === null || line.oran === null || line.prim === null) return;
        const expected = (line.pek * line.oran) / 100;
        if (Math.abs(expected - line.prim) <= 1) return;
        out.push({
          field_code: `${line.code}.PRIM`,
          message_tr: `${line.label}: ${tl(line.pek)} × %${line.oran} = ${tl(expected)}, yazılan ${tl(line.prim)}. Fark: ${tl(line.prim - expected)}.`
        });
      });
      return out;
    }
  },
  {
    code: "T02",
    phase: "draft",
    severity: "error",
    docTypes: ["SGK_TAHAKKUK"],
    title_tr: "Toplam prim satırların toplamına eşit değil",
    description_tr: "Toplam prim, ilk üç prim satırının (kısa vadeli + malüllük yaşlılık ölüm + genel sağlık) toplamıdır; işsizlik hariçtir.",
    run: ({ fields }) => {
      const totals = tahakkukTotals(fields);
      const base = totals.lines.slice(0, 3).map((line) => line.prim);
      if (base.some((value) => value === null) || totals.toplamPrim === null) return [];
      const expected = base.reduce((a, b) => a + b, 0);
      if (Math.abs(expected - totals.toplamPrim) <= 0.05) return [];
      return [
        {
          field_code: "SGK.TOPLAM_PRIM",
          message_tr: `Satır 1-3 toplamı ${tl(expected)}, yazılan toplam prim ${tl(totals.toplamPrim)}. Fark: ${tl(totals.toplamPrim - expected)}.`
        }
      ];
    }
  },
  {
    code: "T03",
    phase: "draft",
    severity: "error",
    docTypes: ["SGK_TAHAKKUK"],
    title_tr: "Prim indirimi PEK × oran ile uyuşmuyor",
    description_tr: "Kanundan doğan prim indirimi, PEK × indirim oranı / 100 tutarına eşit olmalıdır (1 TL tolerans).",
    run: ({ fields }) => {
      const totals = tahakkukTotals(fields);
      if (totals.pek === null || totals.indirimOran === null || totals.indirim === null) return [];
      const expected = (totals.pek * totals.indirimOran) / 100;
      if (Math.abs(expected - totals.indirim) <= 1) return [];
      return [
        {
          field_code: "SGK.IND_TUTAR",
          message_tr: `${tl(totals.pek)} × %${totals.indirimOran} = ${tl(expected)}, yazılan indirim ${tl(totals.indirim)}. Fark: ${tl(totals.indirim - expected)}.`
        }
      ];
    }
  },
  {
    code: "T04",
    phase: "draft",
    severity: "error",
    docTypes: ["SGK_TAHAKKUK"],
    title_tr: "Net prim uyuşmuyor",
    description_tr: "Net prim = toplam prim - prim indirimi.",
    run: ({ fields }) => {
      const totals = tahakkukTotals(fields);
      if (totals.toplamPrim === null || totals.indirim === null || totals.netPrim === null) return [];
      const expected = totals.toplamPrim - totals.indirim;
      if (Math.abs(expected - totals.netPrim) <= 0.05) return [];
      return [
        {
          field_code: "SGK.NET_PRIM",
          message_tr: `Toplam prim ${tl(totals.toplamPrim)} - indirim ${tl(totals.indirim)} = ${tl(expected)}, yazılan net prim ${tl(totals.netPrim)}.`
        }
      ];
    }
  },
  {
    code: "T05",
    phase: "draft",
    severity: "error",
    docTypes: ["SGK_TAHAKKUK"],
    title_tr: "Ödenecek tutar uyuşmuyor",
    description_tr: "Ödenecek net tutar = net prim + işsizlik tutarı.",
    run: ({ fields }) => {
      const totals = tahakkukTotals(fields);
      if (totals.netPrim === null || totals.issizlik === null || totals.odenecek === null) return [];
      const expected = totals.netPrim + totals.issizlik;
      if (Math.abs(expected - totals.odenecek) <= 0.05) return [];
      return [
        {
          field_code: "SGK.ODENECEK",
          message_tr: `Net prim ${tl(totals.netPrim)} + işsizlik ${tl(totals.issizlik)} = ${tl(expected)}, yazılan ödenecek ${tl(totals.odenecek)}.`
        }
      ];
    }
  },
  {
    code: "T06",
    phase: "draft",
    severity: "warn",
    docTypes: ["SGK_TAHAKKUK"],
    title_tr: "Prim oranı ayarlardaki SGK oranından farklı",
    description_tr: "Tahakkuk fişindeki oran resmi kaynaktır; ayarlardaki SGK oranıyla karşılaştırılır.",
    run: ({ fields, doc, sgkRates }) => {
      const rate = sgkRateFor(sgkRates, doc);
      if (!rate) return [];
      const out = [];
      const compare = (code, label, expected) => {
        const actual = amountOf(fields, code);
        const target = Number(expected);
        if (actual === null || !Number.isFinite(target)) return;
        if (Math.abs(actual - target) <= 0.01) return;
        out.push({ field_code: code, message_tr: `${label}: belgede %${actual}, ayarlarda %${target}.` });
      };
      compare("SGK.MYO.ORAN", "Malüllük yaşlılık ölüm oranı", rate.employer_pct);
      compare("SGK.ISSIZLIK.ORAN", "İşsizlik oranı", rate.employer_unemployment_pct);
      return out;
    }
  },
  {
    code: "H02",
    phase: "draft",
    severity: "warn",
    docTypes: ["SGK_HIZMET"],
    title_tr: "Günlük kazanç asgari günlük ücretin altında",
    description_tr: "Günü olan her sigortalıda (ücret + ikramiye) / gün, asgari günlük ücretin altında olamaz.",
    run: ({ lines, settings }) => {
      const minimum = minimumDailyWage(settings);
      if (!minimum) return [];
      return hizmetRows(lines)
        .filter((row) => row.days > 0 && row.pek / row.days < minimum - 0.5)
        .map((row) => ({
          message_tr: `${row.name || row.tckn}: günlük ${tl(row.pek / row.days)}, asgari günlük ücret ${tl(minimum)}.`
        }));
    }
  },
  {
    code: "H03",
    phase: "draft",
    severity: "warn",
    docTypes: ["SGK_HIZMET"],
    title_tr: "Eksik gün nedeni (EGN) boş",
    description_tr: "Ayın gün sayısından az gün bildirilen ve giriş/çıkış tarihi olmayan sigortalıda EGN zorunludur.",
    run: ({ lines, doc }) => {
      const length = monthLength(doc);
      if (!length) return [];
      return hizmetRows(lines)
        .filter((row) => row.days > 0 && row.days < length && !row.hireDate && !row.exitDate && !row.missingCode)
        .map((row) => ({
          message_tr: `${row.name || row.tckn}: ${row.days} gün bildirilmiş, giriş/çıkış yok ve EGN boş.`
        }));
    }
  },
  {
    code: "H04",
    phase: "draft",
    severity: "warn",
    docTypes: ["SGK_HIZMET"],
    title_tr: "İşten çıkış nedeni (İÇN) boş",
    description_tr: "Çıkış günü olan sigortalıda işten çıkış nedeni zorunludur.",
    run: ({ lines }) =>
      hizmetRows(lines)
        .filter((row) => row.exitDate && !row.exitCode)
        .map((row) => ({ message_tr: `${row.name || row.tckn}: çıkış ${row.exitDate}, İÇN boş.` }))
  },
  {
    code: "H01",
    phase: "cross",
    severity: "error",
    docTypes: ["SGK_HIZMET", "SGK_TAHAKKUK"],
    title_tr: "Hizmet listesi ile tahakkuk uyuşmuyor",
    description_tr: "Hizmet listesindeki kişi, gün ve PEK toplamları aynı dönemin tahakkuk fişiyle aynı olmalıdır (1 TL tolerans).",
    run: ({ doc, fields, lines, related }) => {
      const hizmet =
        doc.doc_type === "SGK_HIZMET"
          ? { doc, rows: hizmetRows(lines) }
          : { doc: relatedOf(related, "SGK_HIZMET")[0]?.doc, rows: hizmetRows(relatedOf(related, "SGK_HIZMET")[0]?.lines) };
      const tahakkuk =
        doc.doc_type === "SGK_TAHAKKUK"
          ? { doc, fields }
          : { doc: relatedOf(related, "SGK_TAHAKKUK")[0]?.doc, fields: relatedOf(related, "SGK_TAHAKKUK")[0]?.fields };

      if (!hizmet.doc || !tahakkuk.doc) return [];
      const totals = hizmetTotals(hizmet.rows);
      const declared = tahakkukTotals(tahakkuk.fields);
      const out = [];
      const compare = (label, actual, expected) => {
        if (expected === null || expected === undefined) return;
        if (Math.abs(actual - expected) <= 1) return;
        out.push({ message_tr: `${label}: hizmet listesi ${actual}, tahakkuk ${expected}.` });
      };
      compare("Kişi sayısı", totals.kisi, declared.kisi);
      compare("Gün sayısı", totals.gun, declared.gun);
      compare("PEK", totals.pek, declared.pek);
      return out;
    }
  },
  {
    code: "H05",
    phase: "cross",
    severity: "error",
    docTypes: ["SGK_HIZMET", "MUHSGK"],
    title_tr: "Hizmet listesi ile MUHSGK uyuşmuyor",
    description_tr: "Aynı ayın MUHSGK'sı ile hizmet listesi aynı sigortalıları, aynı gün ve aynı kazançla göstermelidir (1 TL tolerans).",
    run: ({ doc, lines, related }) => {
      const hizmet = doc.doc_type === "SGK_HIZMET" ? hizmetRows(lines) : hizmetRows(relatedOf(related, "SGK_HIZMET")[0]?.lines);
      const muhsgk = relatedOf(related, "MUHSGK")[0];
      if (!hizmet.length || !muhsgk) return [];
      const declared = muhsgkRows(muhsgk.lines);
      if (!declared.length) return [];
      const out = [];
      const byTckn = new Map(declared.filter((row) => row.tckn).map((row) => [row.tckn, row]));
      hizmet.forEach((row) => {
        if (!row.tckn) return;
        const match = byTckn.get(row.tckn);
        if (!match) {
          out.push({ message_tr: `${row.name || row.tckn}: MUHSGK'da yok.` });
          return;
        }
        if (Math.abs(num(row.days) - num(match.days)) > 0.001) {
          out.push({ message_tr: `${row.name || row.tckn}: gün ${num(row.days)}, MUHSGK'da ${num(match.days)}.` });
        }
        if (Math.abs(num(row.pek) - num(match.pek)) > 1) {
          out.push({ message_tr: `${row.name || row.tckn}: kazanç ${tl(num(row.pek))}, MUHSGK'da ${tl(num(match.pek))}.` });
        }
      });
      declared.forEach((row) => {
        if (row.tckn && !hizmet.some((item) => item.tckn === row.tckn)) {
          out.push({ message_tr: `${row.name || row.tckn}: hizmet listesinde yok.` });
        }
      });
      return out;
    }
  },
  {
    code: "H06",
    phase: "cross",
    severity: "error",
    docTypes: ["SGK_TAHAKKUK", "MUHSGK"],
    title_tr: "Tahakkuk ile MUHSGK SGK tutarı uyuşmuyor",
    description_tr: "Tahakkuk fişindeki ödenecek tutar, aynı ayın MUHSGK'sındaki SGK tutarıyla aynı olmalıdır (1 TL tolerans).",
    run: ({ doc, fields, related }) => {
      const tahakkuk =
        doc.doc_type === "SGK_TAHAKKUK" ? tahakkukTotals(fields) : tahakkukTotals(relatedOf(related, "SGK_TAHAKKUK")[0]?.fields);
      const muhsgk = relatedOf(related, "MUHSGK")[0];
      if (!muhsgk || tahakkuk.odenecek === null) return [];
      const parts = ["641", "644", "642"].map((code) => amountOf(muhsgk.fields, code));
      if (parts.every((value) => value === null)) return [];
      const declared = (parts[0] || 0) + (parts[1] || 0) - (parts[2] || 0);
      if (Math.abs(tahakkuk.odenecek - declared) <= 1) return [];
      return [
        {
          message_tr: `Tahakkuk ödenecek ${tl(tahakkuk.odenecek)}, MUHSGK SGK tutarı ${tl(declared)}. Fark: ${tl(tahakkuk.odenecek - declared)}.`
        }
      ];
    }
  },
  {
    code: "K07b",
    phase: "cross",
    severity: "error",
    docTypes: ["KDV1"],
    title_tr: "POS kart tahsilatı beyan edilen kart satışıyla uyuşmuyor",
    description_tr:
      "Aynı ayın POS raporlarındaki kart satışı toplamı, KDV 1'deki POS BİLGİLERİ kart satışı toplamıyla karşılaştırılır. Kart tahsilatı varken beyan 0 ise hata; 1 TL'den fazla fark varsa uyarı (avans veya önceki dönem satışlarıyla açıklanabilir, muhasebeci not ekler).",
    run: ({ fields, pos }) => {
      const reports = Array.isArray(pos) ? pos : [];
      const total = reports.reduce((sum, item) => sum + (Number(item?.card_sales_total) || 0), 0);
      if (!reports.length || total <= 0) return [];
      const declared = readNum(byCode(fields).get(KDV1_CARD_SALES)) ?? 0;
      const basis = `${reports.length} POS raporu toplamı ${tl(total)}`;
      if (declared === 0) {
        return [
          {
            field_code: KDV1_CARD_SALES,
            severity: "error",
            message_tr: `Kart tahsilatı beyan edilmemiş: ${basis}, KDV 1'de beyan edilen kart satışı 0.`
          }
        ];
      }
      const diff = total - declared;
      if (Math.abs(diff) <= 1) return [];
      return [
        {
          field_code: KDV1_CARD_SALES,
          severity: "warn",
          message_tr: `${basis}, KDV 1'de beyan edilen kart satışı ${tl(declared)}. Fark: ${tl(
            diff
          )}. Avans veya önceki dönem satışlarından kaynaklanabilir; açıklama notu ekleyin.`
        }
      ];
    }
  },
  {
    code: "F01",
    phase: "draft",
    severity: "error",
    docTypes: ["GIB_TAHAKKUK"],
    title_tr: "Satırda ödenecek tutar uyuşmuyor",
    description_tr: "Her vergi satırında ödenecek = tahakkuk eden - mahsup edilen (en az 0) olmalıdır.",
    run: ({ lines }) => {
      const out = [];
      gibRows(lines).forEach((row) => {
        const expected = Math.max(row.tahakkukEden - row.mahsupEdilen, 0);
        if (Math.abs(expected - row.odenecek) <= 0.01) return;
        out.push({
          field_code: "",
          message_tr: `${row.kod} ${row.tur}: tahakkuk eden ${tl(row.tahakkukEden)} - mahsup edilen ${tl(
            row.mahsupEdilen
          )} = ${tl(expected)}, yazılan ödenecek ${tl(row.odenecek)}.`
        });
      });
      return out;
    }
  },
  {
    code: "F02",
    phase: "draft",
    severity: "error",
    docTypes: ["GIB_TAHAKKUK"],
    title_tr: "Toplam ödenecek satırların toplamına eşit değil",
    description_tr: "Toplam ödenecek tutar, vergi satırlarındaki ödenecek tutarların toplamına eşit olmalıdır.",
    run: ({ fields, lines }) => {
      const declared = amountOf(fields, "GIB.TOPLAM");
      if (declared === null) return [];
      const rows = gibRows(lines);
      const sum = gibTotals(rows).total;
      if (!rows.length || Math.abs(sum - declared) <= 0.01) return [];
      return [
        {
          field_code: "GIB.TOPLAM",
          message_tr: `Satır toplamı ${tl(sum)}, yazılan toplam ödenecek ${tl(declared)}. Fark: ${tl(declared - sum)}.`
        }
      ];
    }
  },
  {
    code: "F03",
    phase: "cross",
    severity: "error",
    docTypes: ["GIB_TAHAKKUK"],
    title_tr: "Tahakkuk fişi beyanname ile uyuşmuyor",
    description_tr:
      "Fişteki matrah, tahakkuk eden, mahsup edilen ve ödenecek tutarlar bağlı beyannamenin kutularıyla aynı olmalıdır (0,05 TL tolerans).",
    run: ({ lines, linked }) => {
      if (!linked?.doc) return [];
      const map = fieldMap(linked);
      const out = [];
      const compare = (label, actual, expected) => {
        if (expected === null || expected === undefined) return;
        if (actual === null || actual === undefined) {
          out.push({ message_tr: `${label}: beyannamede ${tl(expected)}, fişte satır yok.` });
          return;
        }
        if (Math.abs(actual - expected) <= 0.05) return;
        out.push({
          message_tr: `${label}: fişte ${tl(actual)}, beyannamede ${tl(expected)}. Fark: ${tl(actual - expected)}.`
        });
      };

      if (linked.doc.doc_type === "KDV1") {
        const kdv = gibRow(lines, "KDV");
        if (!kdv) return out;
        const values = kdv1Values(linked.doc, map);
        compare("KDV matrah", kdv.matrah, values.matrah);
        compare("KDV tahakkuk eden", kdv.tahakkukEden, values.calculated);
        compare("KDV mahsup edilen", kdv.mahsupEdilen, values.deductions);
        compare("KDV ödenecek", kdv.odenecek, values.payable);
      }

      if (linked.doc.doc_type === "MUHSGK") {
        const stpj = gibRow(lines, "STPJ");
        if (!stpj) return out;
        const values = muhsgkValues(linked.doc, map);
        compare("Stopaj tahakkuk eden", stpj.tahakkukEden, values.terkinAfter);
      }

      if (["KURUM_GECICI", "GELIR_GECICI"].includes(linked.doc.doc_type)) {
        const kgv = gibRow(lines, "KGV");
        if (!kgv) return out;
        const values = geciciValues(linked.doc, map);
        compare("Geçici vergi matrahı", kgv.matrah, matrahOf(linked.fields));
        compare("Geçici vergi tahakkuk eden", kgv.tahakkukEden, values.calculated);
        compare("Geçici vergi ödenecek", kgv.odenecek, values.payable);
      }

      return out;
    }
  },
  {
    code: "F04",
    phase: "cross",
    severity: "error",
    docTypes: ["GIB_TAHAKKUK"],
    title_tr: "KDV devir zinciri kopuk",
    description_tr:
      "Önceki dönemde mahsup edilen KDV tahakkuk edenden fazlaysa devreden KDV oluşur; bu fişteki mahsup en az o devreden tutar kadar olmalıdır.",
    run: ({ lines, prevSlip }) => {
      if (!prevSlip?.lines) return [];
      const current = gibRow(lines, "KDV");
      const previous = gibRow(prevSlip.lines, "KDV");
      if (!current || !previous) return [];
      const carried = Math.max(previous.mahsupEdilen - previous.tahakkukEden, 0);
      if (carried <= 0.01) return [];
      if (current.mahsupEdilen - carried >= -0.01) return [];
      return [
        {
          message_tr: `Önceki dönemden devreden KDV ${tl(carried)}, bu fişteki mahsup ${tl(
            current.mahsupEdilen
          )}. Eksik: ${tl(carried - current.mahsupEdilen)}.`
        }
      ];
    }
  },
  {
    code: "F05",
    phase: "draft",
    severity: "error",
    docTypes: ["GIB_TAHAKKUK"],
    title_tr: "Geçici vergi matrah × oran ile uyuşmuyor",
    description_tr: "KGV satırında tahakkuk eden vergi, matrah × kurumlar vergisi oranına eşit olmalıdır (0,05 TL tolerans).",
    run: ({ lines, settings }) => {
      const rate = Number(settings?.corporate_tax_rate?.value) || 25;
      const out = [];
      gibRows(lines)
        .filter((row) => row.tur === "KGV")
        .forEach((row) => {
          const expected = (row.matrah * rate) / 100;
          if (Math.abs(expected - row.tahakkukEden) <= 0.05) return;
          out.push({
            message_tr: `KGV: ${tl(row.matrah)} × %${rate} = ${tl(expected)}, tahakkuk eden ${tl(
              row.tahakkukEden
            )}. Fark: ${tl(row.tahakkukEden - expected)}.`
          });
        });
      return out;
    }
  },
  {
    code: "F06",
    phase: "cross",
    severity: "warn",
    docTypes: ["KDV1", "MUHSGK", "KURUM_GECICI", "GELIR_GECICI"],
    title_tr: "Beyannamenin tahakkuk fişi yok",
    description_tr: "Onaylı her beyannamenin bir GİB tahakkuk fişi olmalıdır; ödenecek tutar ve vade oradan gelir.",
    run: ({ doc, slips }) => {
      if (!Array.isArray(slips) || slips.length) return [];
      return [{ message_tr: `${doc.doc_type} için yüklenmiş tahakkuk fişi yok.` }];
    }
  },
  {
    code: "G001",
    phase: "draft",
    severity: "error",
    docTypes: "ALL",
    title_tr: "Dönem bilgisi eksik",
    description_tr: "Beyannamenin dönemi (yıl / ay) okunamadı.",
    run: ({ doc }) => {
      const monthly = !["GELIR", "KURUMLAR"].includes(doc.doc_type);
      if (!doc.period_year) return [{ message_tr: "Dönem yılı boş." }];
      if (monthly && !doc.period_month && !doc.period_quarter)
        return [{ message_tr: "Dönem ayı boş." }];
      return [];
    }
  },
  {
    code: "G002",
    phase: "draft",
    severity: "error",
    docTypes: "ALL",
    title_tr: "Dönem gelecekte",
    description_tr: "Beyanname dönemi bugünden sonra olamaz.",
    run: ({ doc }) => {
      const now = new Date();
      const year = Number(doc.period_year);
      const month = Number(doc.period_month) || 12;
      if (!year) return [];
      const end = new Date(year, month - 1, 1);
      return end > new Date(now.getFullYear(), now.getMonth(), 1)
        ? [{ message_tr: `Dönem: ${doc.period_month || "-"}/${year}` }]
        : [];
    }
  },
  {
    code: "G003",
    phase: "draft",
    severity: "error",
    docTypes: "ALL",
    title_tr: "Belge türü belirlenemedi",
    description_tr: "Tür seçilmeden beyanname onaylanamaz.",
    run: ({ doc }) => (doc.doc_type && doc.doc_type !== "UNKNOWN" ? [] : [{ message_tr: "Tür: UNKNOWN" }])
  },
  {
    code: "K001",
    phase: "draft",
    severity: "error",
    docTypes: "ALL",
    title_tr: "Hiçbir kutu okunamadı",
    description_tr: "Beyannamede okunmuş bir tutar yok; onaylamadan önce değerleri girin.",
    run: ({ fields }) =>
      fields.some((f) => readNum(f) !== null) ? [] : [{ message_tr: "Tüm kutular boş." }]
  },
  {
    code: "GV003",
    phase: "draft",
    severity: "warn",
    docTypes: "ALL",
    title_tr: "Düzeltme beyannamesi",
    description_tr: "Belge düzeltme olarak işaretli; hangi beyannameyi değiştirdiği kayıtlı değil.",
    run: ({ doc }) =>
      doc.is_correction && !doc.supersedes && !doc.duplicate_of
        ? [{ message_tr: "Düzeltme kaynağı belirtilmemiş." }]
        : []
  },
  {
    code: "P001",
    phase: "cross",
    severity: "warn",
    docTypes: ["KDV1"],
    title_tr: "Önceki dönem beyannamesi yok",
    description_tr: "Bir önceki ayın onaylı KDV 1 beyannamesi bulunamadı.",
    run: ({ doc, previous }) =>
      previous ? [] : [{ message_tr: "Önceki dönem KDV 1 onayı yok." }]
  },
  {
    code: "P002",
    phase: "cross",
    severity: "warn",
    docTypes: ["KDV1"],
    title_tr: "Devreden KDV zinciri uyuşmuyor",
    description_tr: "Önceki dönemin devreden KDV'si, bu beyannamedeki önceki dönemden devreden tutarla aynı değil.",
    run: ({ fields, previousFields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      if (!previousFields) return [];
      const prevCarried = readNum(byCode(previousFields).get(KDV_CARRIED));
      const currentPrev = readNum(byCode(fields).get(KDV_PREV_CARRIED));
      if (prevCarried === null || currentPrev === null) return [];
      return Math.abs(prevCarried - currentPrev) > tol
        ? [
            {
              field_code: KDV_PREV_CARRIED,
              message_tr: `Önceki dönem devreden: ${prevCarried.toFixed(2)} TL · Bu beyannamede: ${currentPrev.toFixed(2)} TL.`
            }
          ]
        : [];
    }
  },
  {
    code: "X001",
    phase: "cross",
    severity: "error",
    docTypes: "ALL",
    title_tr: "Aynı dönem için başka onaylı beyanname var",
    description_tr: "Bir şirket + tür + dönem için yalnızca bir onaylı beyanname olabilir.",
    run: ({ conflicts }) =>
      conflicts && conflicts.length
        ? [{ message_tr: `${conflicts.length} onaylı kayıt aynı dönemi kapsıyor.` }]
        : []
  },
  {
    code: "X002",
    phase: "cross",
    severity: "warn",
    docTypes: "ALL",
    title_tr: "Düzeltme zinciri boş",
    description_tr: "Düzeltme olarak onaylanan beyanname önceki sürüme bağlanmadı.",
    run: ({ doc }) =>
      doc.is_correction && !doc.supersedes ? [{ message_tr: "Önceki sürüm bağlanmadı." }] : []
  },
  {
    code: "K-KKEG",
    phase: "draft",
    severity: "error",
    docTypes: ["KURUMLAR"],
    title_tr: "KKEG detayı beyan edilen KKEG ile uyuşmuyor",
    description_tr: "Ek tablodaki KKEG satırlarının toplamı, ticari kazanç bölümündeki KKEG tutarına eşit olmalıdır.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const declared = kNum(fields, "KUR.P2.KKEG");
      if (declared === null) return [];
      let total = 0;
      let any = false;
      for (let row = 1; row <= 8; row += 1) {
        const value = kNum(fields, `KUR.P8.KKEG.${row}.TUTAR`);
        if (value !== null) {
          total += value;
          any = true;
        }
      }
      if (!any || Math.abs(total - declared) <= tol) return [];
      return [
        {
          field_code: "KUR.P2.KKEG",
          message_tr: `KKEG detayı toplamı ${tl(total)}, beyan edilen KKEG ${tl(declared)}. Fark: ${tl(total - declared)}.`
        }
      ];
    }
  },
  {
    code: "BS1",
    phase: "draft",
    severity: "error",
    docTypes: ["KURUMLAR"],
    title_tr: "Aktif toplamı uyuşmuyor",
    description_tr: "Dönen varlıklar + duran varlıklar, aktif toplamına eşit olmalıdır.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const out = [];
      KUR_COLS.forEach(({ key, label }) => {
        const donen = kNum(fields, `KUR.P6.DONEN_VARLIKLAR.${key}`);
        const duran = kNum(fields, `KUR.P6.DURAN_VARLIKLAR.${key}`);
        const total = kNum(fields, `KUR.P6.AKTIF_TOPLAM.${key}`);
        const expected = kSum(donen, duran);
        if (expected === null || total === null || Math.abs(expected - total) <= tol) return;
        out.push({
          field_code: `KUR.P6.AKTIF_TOPLAM.${key}`,
          message_tr: `${label}: dönen (${tl(donen ?? 0)}) + duran (${tl(duran ?? 0)}) = ${tl(expected)}, aktif toplamı ${tl(total)}.`
        });
      });
      return out;
    }
  },
  {
    code: "BS2",
    phase: "draft",
    severity: "error",
    docTypes: ["KURUMLAR"],
    title_tr: "Pasif toplamı uyuşmuyor",
    description_tr: "Kısa vadeli + uzun vadeli yabancı kaynaklar + öz kaynaklar, pasif toplamına eşit olmalıdır.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const out = [];
      KUR_COLS.forEach(({ key, label }) => {
        const kisa = kNum(fields, `KUR.P6.KISA_VADELI_YABANCI_KAYNAKLAR.${key}`);
        const uzun = kOr0(fields, `KUR.P6.UZUN_VADELI_YABANCI_KAYNAKLAR.${key}`);
        const oz = kNum(fields, `KUR.P6.OZ_KAYNAKLAR_TOPLAM.${key}`);
        const total = kNum(fields, `KUR.P6.PASIF_TOPLAM.${key}`);
        // The equity total is not always printed; BS3 checks it in that case.
        if (oz === null || kisa === null || total === null) return;
        const expected = kisa + uzun + oz;
        if (Math.abs(expected - total) <= tol) return;
        out.push({
          field_code: `KUR.P6.PASIF_TOPLAM.${key}`,
          message_tr: `${label}: kısa (${tl(kisa ?? 0)}) + uzun (${tl(uzun ?? 0)}) + öz kaynak (${tl(oz ?? 0)}) = ${tl(expected)}, pasif toplamı ${tl(total)}.`
        });
      });
      return out;
    }
  },
  {
    code: "BS3",
    phase: "draft",
    severity: "error",
    docTypes: ["KURUMLAR"],
    title_tr: "Öz kaynak toplamı uyuşmuyor",
    description_tr: "Öz kaynaklar = sermaye + sermaye yedekleri + kâr yedekleri + geçmiş yıl kârları - geçmiş yıl zararları + dönem net kârı.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const out = [];
      KUR_COLS.forEach(({ key, label }) => {
        const total = kEquity(fields, key);
        const capital = kNum(fields, `KUR.P6.ODENMIS_SERMAYE.${key}`);
        const netProfit = kNum(fields, `KUR.P6.DONEM_NET_KARI.${key}`);
        if (total === null || capital === null || netProfit === null) return;
        const expected =
          capital +
          kOr0(fields, `KUR.P6.SERMAYE_YEDEKLERI.${key}`) +
          kOr0(fields, `KUR.P6.KAR_YEDEKLERI.${key}`) +
          kOr0(fields, `KUR.P6.GECMIS_YIL_KARLARI.${key}`) +
          kOr0(fields, `KUR.P6.GECMIS_YIL_ZARARLARI.${key}`) +
          netProfit;
        if (Math.abs(expected - total) <= tol) return;
        out.push({
          field_code: `KUR.P6.OZ_KAYNAKLAR_TOPLAM.${key}`,
          message_tr: `${label}: hesaplanan öz kaynak ${tl(expected)}, beyan edilen ${tl(total)}. Fark: ${tl(expected - total)}.`
        });
      });
      return out;
    }
  },
  {
    code: "GT1",
    phase: "draft",
    severity: "error",
    docTypes: ["KURUMLAR"],
    title_tr: "Net satışlar uyuşmuyor",
    description_tr: "Net satışlar = brüt satışlar - satış indirimleri.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const out = [];
      KUR_COLS.forEach(({ key, label }) => {
        const brut = kNum(fields, `KUR.P7.BRUT_SATISLAR.${key}`);
        const indirim = kOr0(fields, `KUR.P7.SATIS_INDIRIMLERI.${key}`);
        const net = kNum(fields, `KUR.P7.NET_SATISLAR.${key}`);
        if (brut === null || net === null) return;
        const expected = brut + indirim;
        if (Math.abs(expected - net) <= tol) return;
        out.push({
          field_code: `KUR.P7.NET_SATISLAR.${key}`,
          message_tr: `${label}: brüt ${tl(brut ?? 0)} - indirim ${tl(Math.abs(indirim ?? 0))} = ${tl(expected)}, net satışlar ${tl(net)}.`
        });
      });
      return out;
    }
  },
  {
    code: "GT2",
    phase: "draft",
    severity: "error",
    docTypes: ["KURUMLAR"],
    title_tr: "Gelir tablosu zinciri kopuk",
    description_tr: "Brüt satış kârı, faaliyet kârı, olağan kâr ve dönem kârı satırları kendi hesap zincirleriyle uyuşmuyor.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const out = [];
      KUR_COLS.forEach(({ key, label }) => {
        const n = (slug) => kNum(fields, `KUR.P7.${slug}.${key}`);
        const z = (slug) => kOr0(fields, `KUR.P7.${slug}.${key}`);
        const brutKar = kSum(n("NET_SATISLAR"), z("SATISLARIN_MALIYETI"));
        const faaliyet = kSum(brutKar, z("FAALIYET_GIDERLERI"));
        const olagan = kSum(faaliyet, z("DIGER_OLAGAN_GELIR"), z("DIGER_OLAGAN_GIDER"), z("FINANSMAN_GIDERLERI"));
        const donem = kSum(olagan, z("OLAGANDISI_GELIR"), z("OLAGANDISI_GIDER"));

        [
          ["BRUT_SATIS_KARI", brutKar, "Brüt satış kârı"],
          ["FAALIYET_KARI", faaliyet, "Faaliyet kârı"],
          ["OLAGAN_KAR", olagan, "Olağan kâr"],
          ["DONEM_KARI", donem, "Dönem kârı"]
        ].forEach(([slug, expected, title]) => {
          const actual = n(slug);
          if (expected === null || actual === null || Math.abs(expected - actual) <= tol) return;
          out.push({
            field_code: `KUR.P7.${slug}.${key}`,
            message_tr: `${label} · ${title}: hesaplanan ${tl(expected)}, beyan edilen ${tl(actual)}. Fark: ${tl(expected - actual)}.`
          });
        });
      });
      return out;
    }
  },
  {
    code: "GT3",
    phase: "draft",
    severity: "error",
    docTypes: ["KURUMLAR"],
    title_tr: "Dönem kârı ile ticari bilanço kârı uyuşmuyor",
    description_tr: "Gelir tablosundaki dönem kârı, ticari kazanç bölümündeki ticari bilanço kârına eşit olmalıdır.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const statement = kNum(fields, "KUR.P7.DONEM_KARI.CUR");
      const commercial = kNum(fields, "KUR.P2.TICARI_BILANCO_KARI");
      if (statement === null || commercial === null || Math.abs(statement - commercial) <= tol) return [];
      return [
        {
          field_code: "KUR.P2.TICARI_BILANCO_KARI",
          message_tr: `Gelir tablosu dönem kârı ${tl(statement)}, ticari bilanço kârı ${tl(commercial)}. Fark: ${tl(statement - commercial)}.`
        }
      ];
    }
  },
  {
    code: "GT4",
    phase: "draft",
    severity: "error",
    docTypes: ["KURUMLAR"],
    title_tr: "Dönem net kârı iki tabloda farklı",
    description_tr: "Dönem net kârı bilançoda ve gelir tablosunda aynı olmalıdır.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const balance = kNum(fields, "KUR.P6.DONEM_NET_KARI.CUR");
      const statement = kNum(fields, "KUR.P7.DONEM_NET_KARI.CUR");
      if (balance === null || statement === null || Math.abs(balance - statement) <= tol) return [];
      return [
        {
          field_code: "KUR.P7.DONEM_NET_KARI.CUR",
          message_tr: `Bilanço dönem net kârı ${tl(balance)}, gelir tablosu dönem net kârı ${tl(statement)}. Fark: ${tl(balance - statement)}.`
        }
      ];
    }
  },
  {
    code: "GT5",
    phase: "draft",
    severity: "error",
    docTypes: ["KURUMLAR"],
    title_tr: "Vergi karşılığı hesaplanan vergiden farklı",
    description_tr: "Gelir tablosundaki vergi karşılığı, vergi bildirimindeki hesaplanan kurumlar vergisine eşit olmalıdır.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const provision = kNum(fields, "KUR.P7.VERGI_KARSILIGI.CUR");
      const calculated = kNum(fields, "KUR.P4.HESAPLANAN_KV");
      if (provision === null || calculated === null) return [];
      const provisionAbs = Math.abs(provision);
      if (Math.abs(provisionAbs - calculated) <= tol) return [];
      return [
        {
          field_code: "KUR.P7.VERGI_KARSILIGI.CUR",
          message_tr: `Vergi karşılığı ${tl(provisionAbs)}, hesaplanan kurumlar vergisi ${tl(calculated)}. Fark: ${tl(provisionAbs - calculated)}.`
        }
      ];
    }
  },
  {
    code: "EQ1",
    phase: "draft",
    severity: "warn",
    docTypes: ["KURUMLAR"],
    title_tr: "Geçmiş yıl kârları önceki dönem net kârıyla uyuşmuyor",
    description_tr: "Geçmiş yıl kârlarındaki artış, önceki dönemin net kârına eşit olmalıdır (dağıtım yoksa).",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const cur = kNum(fields, "KUR.P6.GECMIS_YIL_KARLARI.CUR");
      const prev = kNum(fields, "KUR.P6.GECMIS_YIL_KARLARI.PREV");
      const previousProfit = kNum(fields, "KUR.P6.DONEM_NET_KARI.PREV");
      if (cur === null || prev === null || previousProfit === null) return [];
      const diff = cur - prev - previousProfit;
      if (Math.abs(diff) <= tol) return [];
      return [
        {
          field_code: "KUR.P6.GECMIS_YIL_KARLARI.CUR",
          message_tr: `Geçmiş yıl kârları artışı ${tl(cur - prev)}, önceki dönem net kârı ${tl(previousProfit)}. Fark: ${tl(diff)}.`
        }
      ];
    }
  },
  {
    code: "EQ2",
    phase: "draft",
    severity: "warn",
    docTypes: ["KURUMLAR"],
    title_tr: "Öz kaynak hareketi uyuşmuyor",
    description_tr: "Öz kaynak (cari) = öz kaynak (önceki) + dönem net kârı + sermaye artışı.",
    run: ({ fields, tolerance }) => {
      const tol = tolerance ?? TOLERANCE;
      const equityCur = kEquity(fields, "CUR");
      const equityPrev = kEquity(fields, "PREV");
      const netProfit = kNum(fields, "KUR.P6.DONEM_NET_KARI.CUR");
      if (equityCur === null || equityPrev === null || netProfit === null) return [];
      const capitalChange =
        kOr0(fields, "KUR.P6.ODENMIS_SERMAYE.CUR") - kOr0(fields, "KUR.P6.ODENMIS_SERMAYE.PREV");
      const diff = equityCur - (equityPrev + netProfit + capitalChange);
      if (Math.abs(diff) <= tol) return [];
      return [
        {
          field_code: "KUR.P6.OZ_KAYNAKLAR_TOPLAM.CUR",
          message_tr: `Öz kaynak ${tl(equityCur)}; önceki ${tl(equityPrev)} + net kâr ${tl(netProfit)} + sermaye değişimi ${tl(capitalChange)} = ${tl(
            equityPrev + netProfit + capitalChange
          )}. Fark: ${tl(diff)}.`
        }
      ];
    }
  },
  {
    code: "EQ4",
    phase: "draft",
    severity: "warn",
    docTypes: ["KURUMLAR"],
    title_tr: "Bilançoda geçmiş yıl zararı var, mahsup beyan edilmemiş",
    description_tr: "Bilançoda geçmiş yıl zararı bulunuyor ancak beyannamede mahsup edilen zarar yok.",
    run: ({ fields }) => {
      const losses = kNum(fields, "KUR.P6.GECMIS_YIL_ZARARLARI.CUR");
      if (losses === null || Math.abs(losses) <= 0) return [];
      const deducted = kNum(fields, "KUR.P2.ZARAR_MAHSUBU");
      const carried = kNum(fields, "KUR.P5.DEVIREN_ZARAR");
      if ((deducted !== null && deducted !== 0) || (carried !== null && carried !== 0)) return [];
      return [
        {
          field_code: "KUR.P6.GECMIS_YIL_ZARARLARI.CUR",
          message_tr: `Bilançoda ${tl(Math.abs(losses))} geçmiş yıl zararı var; beyannamede mahsup edilen zarar 0.`
        }
      ];
    }
  }
];

const appliesTo = (rule, docType) =>
  rule.docTypes === "ALL" || (Array.isArray(rule.docTypes) && rule.docTypes.includes(docType));

const runRules = (phase, ctx) =>
  RULES.filter((rule) => rule.phase === phase && appliesTo(rule, ctx.doc.doc_type))
    .filter((rule) => !ctx.activeCodes || ctx.activeCodes.has(rule.code))
    .flatMap((rule) => {
      let results = [];
      try {
        results = rule.run(ctx) || [];
      } catch (e) {
        results = [];
      }
      return results.map((r) => ({
        rule_code: rule.code,
        phase,
        severity: r.severity || rule.severity,
        title_tr: rule.title_tr,
        message_tr: r.message_tr || rule.description_tr,
        field_code: r.field_code || ""
      }));
    });

export const runDraftRules = (ctx) => runRules("draft", ctx);

export const runCrossRules = (ctx) => runRules("cross", ctx);

// Colour of each box on the review screen: red beats yellow.
export function fieldStatuses(findings = []) {
  const map = new Map();
  findings.forEach((f) => {
    if (!f.field_code) return;
    const current = map.get(f.field_code);
    if (f.severity === "error") map.set(f.field_code, "error");
    else if (f.severity === "warn" && current !== "error") map.set(f.field_code, "warn");
  });
  return map;
}

export const hasBlockingErrors = (findings = []) => findings.some((f) => f.severity === "error");