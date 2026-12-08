// The address of a page of /usuarios. Page 1 has no parameter.
export function userListAddress(pagina: number): string {
  return pagina > 1 ? `/usuarios?pagina=${String(pagina)}` : "/usuarios";
}
