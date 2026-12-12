import React from "react";
import { Link } from "react-router-dom";
import { formatNumber } from "@/lib/format";
import StateChip from "./StateChip";

// One figure of a report: clickable to its source document, or an "eksik"
// badge when the period has no approved document / the box was not read.
export default function NumCell({ value, docId, decimals = 2, tone = "", suffix = "", badge }) {
  if (value === null || value === undefined || value === "" || Number.isNaN(Number(value))) {
    return <StateChip state="missing" label={badge} />;
  }
  const text = `${formatNumber(value, decimals)}${suffix ? ` ${suffix}` : ""}`;
  if (!docId) return <span className={`digits ${tone}`}>{text}</span>;
  return (
    <Link to={`/declarations/${docId}`} className={`digits text-primary hover:underline ${tone}`}>
      {text}
    </Link>
  );
}