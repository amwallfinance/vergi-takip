// Extra fields hold document-type specific data. Some describe the document
// itself (tax office, period, year, approval time) and belong with the document
// identity; the rest are calculation details and belong with the amounts.
const IDENTITY_PATTERN = /(vergi\s*dairesi|dairesi|m[uü]d[uü]rl[uü][gğ][uü]|d[oö]nem|y[ıi]l[ıi]|onay|beyan|vade)/i;

export function isIdentityExtra(item) {
  return IDENTITY_PATTERN.test(item?.label || "");
}