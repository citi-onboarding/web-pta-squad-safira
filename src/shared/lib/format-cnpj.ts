const CNPJ_DIGITS = /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/;

// The API stores the CNPJ as 14 digits; on screen it reads 00.000.000/0000-00.
export function formatCnpj(cnpj: string): string {
  return cnpj.replace(CNPJ_DIGITS, "$1.$2.$3/$4-$5");
}
