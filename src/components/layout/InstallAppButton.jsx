import React from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/LanguageContext";
import { usePwaInstall } from "@/lib/pwaInstall";

const ETIKET = { ar: "تثبيت التطبيق", tr: "Uygulamayı yükle", en: "Install app" };

// Chrome/Edge uygulamayı yüklenebilir bulduğunda görünür; yüklendikten sonra kaybolur.
export default function InstallAppButton({ className = "" }) {
  const { lang } = useLang();
  const { kurulabilir, kur } = usePwaInstall();
  if (!kurulabilir) return null;
  const etiket = ETIKET[lang] || ETIKET.en;
  return (
    <Button variant="outline" size="sm" onClick={kur} title={etiket} className={`gap-2 h-9 ${className}`}>
      <Download className="h-4 w-4" />
      <span className="hidden sm:inline">{etiket}</span>
    </Button>
  );
}
