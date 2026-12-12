import React from "react";
import UploadDropzone from "@/components/documents/UploadDropzone";
import { dt } from "@/lib/declI18n";
import { useLang } from "@/lib/LanguageContext";

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.xml,application/pdf,image/png,image/jpeg,text/xml,application/xml";

export default function DeclarationDropzone({ onFiles, disabled }) {
  const { lang } = useLang();
  return (
    <UploadDropzone
      onFiles={onFiles}
      disabled={disabled}
      accept={ACCEPT}
      hint={dt(lang, "inbox.drop_hint")}
    />
  );
}