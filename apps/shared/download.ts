/**
 * Saves a CSV export as a browser download. The CSV string already carries its
 * one UTF-8 BOM (toCsv adds exactly one), so it is passed to the Blob unchanged —
 * never add a second BOM here.
 *
 * The object URL is revoked after 30 seconds, not immediately: slow devices and
 * long downloads must not lose the file, but the blob is still released.
 */
export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Local date and time as YYYY-MM-DD HH:mm for export columns. */
export function formatLocalDateTime(date: Date): string {
  const two = (value: number) => String(value).padStart(2, "0");
  return (
    `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ` +
    `${two(date.getHours())}:${two(date.getMinutes())}`
  );
}

/** Local date stamp (YYYYMMDD) for export filenames. */
export function localDateStamp(date = new Date()): string {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}${two(date.getMonth() + 1)}${two(date.getDate())}`;
}
