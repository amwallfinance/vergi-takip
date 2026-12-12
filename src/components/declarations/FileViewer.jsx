import React, { useEffect, useState } from "react";
import { ExternalLink, FileWarning } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signedFileUrl } from "@/lib/declarations";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

export default function FileViewer({ fileUri, fileName, mime }) {
  const { lang } = useLang();
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setUrl("");
    setError("");
    if (!fileUri) return undefined;
    signedFileUrl(fileUri)
      .then((signed) => alive && setUrl(signed))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [fileUri]);

  const isPdf = /pdf/i.test(mime || "") || /\.pdf$/i.test(fileName || "");
  const isImage = /^image/i.test(mime || "") || /\.(png|jpe?g|webp|gif)$/i.test(fileName || "");

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">{dt(lang, "review.original")}</h3>
        {url && (
          <Button size="sm" variant="ghost" asChild>
            <a href={url} target="_blank" rel="noreferrer">
              <ExternalLink className="h-3.5 w-3.5" />
              {dt(lang, "review.open_file")}
            </a>
          </Button>
        )}
      </div>

      <div className="rounded-xl border border-border bg-muted overflow-hidden h-[72vh] flex items-center justify-center">
        {error ? (
          <div className="p-6 text-center text-sm text-destructive flex flex-col items-center gap-2">
            <FileWarning className="h-6 w-6" />
            {error}
          </div>
        ) : !url ? (
          <div className="w-6 h-6 border-2 border-border border-t-primary rounded-full animate-spin" />
        ) : isPdf ? (
          <iframe src={url} title={fileName || "declaration"} className="w-full h-full bg-white" />
        ) : isImage ? (
          <img src={url} alt={fileName || "declaration"} className="w-full h-full object-contain" />
        ) : (
          <a href={url} target="_blank" rel="noreferrer" className="text-sm text-primary underline">
            {fileName}
          </a>
        )}
      </div>
      <p className="text-[11px] text-muted-foreground truncate" dir="ltr">
        {fileName}
      </p>
    </div>
  );
}