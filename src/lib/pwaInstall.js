// Uygulamayı Chrome/Edge'de "uygulama olarak yükle" desteği (PWA).
// beforeinstallprompt olayı sayfa açılır açılmaz gelebilir; bu yüzden modül main.jsx'te erkenden yüklenir.
import { useEffect, useState } from "react";

let bekleyenIstem = null;
const dinleyiciler = new Set();
const bildir = () => dinleyiciler.forEach((f) => f());

export const kuruluMu = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    bekleyenIstem = e;
    bildir();
  });
  window.addEventListener("appinstalled", () => {
    bekleyenIstem = null;
    bildir();
  });
  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  }
}

export function usePwaInstall() {
  const [, yenile] = useState(0);
  useEffect(() => {
    const f = () => yenile((n) => n + 1);
    dinleyiciler.add(f);
    return () => dinleyiciler.delete(f);
  }, []);
  return {
    kurulabilir: !!bekleyenIstem && !kuruluMu(),
    async kur() {
      if (!bekleyenIstem) return false;
      const istem = bekleyenIstem;
      bekleyenIstem = null;
      istem.prompt();
      const { outcome } = await istem.userChoice.catch(() => ({ outcome: "dismissed" }));
      bildir();
      return outcome === "accepted";
    },
  };
}
