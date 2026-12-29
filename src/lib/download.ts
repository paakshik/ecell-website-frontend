/** Download a Blob as a file in a way that works in Chrome, Firefox and Safari. */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  // Keep the link and URL alive for a while. Safari and Firefox need time
  // to start the download before the URL is revoked.
  window.setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 10000);
}

/** Build a CSV file and start the download. */
export function downloadCsvText(
  fileName: string,
  header: string[],
  lines: string[][],
  cell: (value: string) => string,
) {
  const content = [header, ...lines]
    .map((line) => line.map(cell).join(","))
    .join("\r\n");
  const blob = new Blob(["\uFEFF" + content], {
    type: "text/csv;charset=utf-8;",
  });
  downloadBlob(blob, fileName.endsWith(".csv") ? fileName : `${fileName}.csv`);
}

/** Escape one CSV cell and block spreadsheet formula prefixes. */
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
