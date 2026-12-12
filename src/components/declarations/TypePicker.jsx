import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TYPE_ORDER, typeLabel } from "@/lib/taxTypes";
import { useLang } from "@/lib/LanguageContext";

export default function TypePicker({ value, onChange, disabled, className }) {
  const { lang } = useLang();
  return (
    <Select value={value || ""} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className={className}>
        <SelectValue placeholder="—" />
      </SelectTrigger>
      <SelectContent>
        {TYPE_ORDER.map((code) => (
          <SelectItem key={code} value={code}>
            {typeLabel(code, lang)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}