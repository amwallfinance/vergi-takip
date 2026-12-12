// Renders a DOM region to a multi-page A4 PDF (image based, so Arabic/RTL
// text keeps its exact shape and layout).

import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export async function exportElementToPdf(element, filename) {
  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: "#ffffff",
    useCORS: true,
    ignoreElements: (el) => el.dataset && el.dataset.pdfIgnore !== undefined,
  });

  const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 24;
  const contentW = pageW - margin * 2;
  const pageContentH = pageH - margin * 2;
  const sliceHeight = Math.floor((pageContentH * canvas.width) / contentW);

  let offset = 0;
  let first = true;

  while (offset < canvas.height) {
    const height = Math.min(sliceHeight, canvas.height - offset);
    const slice = document.createElement("canvas");
    slice.width = canvas.width;
    slice.height = height;
    const ctx = slice.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, slice.width, slice.height);
    ctx.drawImage(canvas, 0, offset, canvas.width, height, 0, 0, canvas.width, height);

    if (!first) pdf.addPage();
    pdf.addImage(
      slice.toDataURL("image/jpeg", 0.92),
      "JPEG",
      margin,
      margin,
      contentW,
      (height * contentW) / canvas.width
    );

    first = false;
    offset += sliceHeight;
  }

  pdf.save(filename);
}