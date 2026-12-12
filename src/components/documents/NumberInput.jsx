import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatNumber, parseAmount } from "@/lib/format";

function toDisplay(value, decimals, trimZeros) {
  if (value === "" || value === null || value === undefined) return "";
  const n = parseAmount(value);
  if (isNaN(n)) return "";
  let out = formatNumber(n, decimals);
  if (trimZeros) out = out.replace(/,?0+$/, "");
  return out === "" ? "0" : out;
}

// Numeric input that shows Turkish number formatting (1.234,56) and keeps a
// plain value for parsing on save.
export default function NumberInput({ value, onChange, decimals = 2, trimZeros = false, className, ...props }) {
  const [text, setText] = useState(() => toDisplay(value, decimals, trimZeros));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(toDisplay(value, decimals, trimZeros));
  }, [value, decimals, trimZeros, focused]);

  const handleBlur = (e) => {
    setFocused(false);
    const formatted = toDisplay(e.target.value, decimals, trimZeros);
    setText(formatted);
    if (formatted !== e.target.value) onChange(formatted);
  };

  return (
    <Input
      {...props}
      type="text"
      inputMode="decimal"
      dir="ltr"
      value={text}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        setText(e.target.value);
        onChange(e.target.value);
      }}
      onBlur={handleBlur}
      className={cn("digits text-end", className)}
    />
  );
}