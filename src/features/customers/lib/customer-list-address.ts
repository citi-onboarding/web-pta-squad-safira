// The address of the client list on a term and a page. The first page and an
// empty term stay out of it.
export function customerListAddress(busca: string, pagina: number): string {
  const params = new URLSearchParams();
  if (busca !== "") {
    params.set("busca", busca);
  }
  if (pagina > 1) {
    params.set("pagina", String(pagina));
  }
  const query = params.toString();
  return query === "" ? "/clientes" : `/clientes?${query}`;
}
