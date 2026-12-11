// The address of a page of /sync. Page 1 has no parameter.
export function syncLogAddress(pagina: number): string {
  return pagina > 1 ? `/sync?pagina=${String(pagina)}` : "/sync";
}
