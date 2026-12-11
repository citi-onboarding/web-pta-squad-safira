// The address of a page of /substituicoes. Page 1 has no parameter.
export function substitutionListAddress(pagina: number): string {
  return pagina > 1
    ? `/substituicoes?pagina=${String(pagina)}`
    : "/substituicoes";
}
