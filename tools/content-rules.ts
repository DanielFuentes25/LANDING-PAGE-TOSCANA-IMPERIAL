export const FORBIDDEN: readonly { name: string; pattern: RegExp }[] = [
  { name: "un valor en pesos", pattern: /\$\s?\d/ },
  { name: "una cifra de millones", pattern: /\d{1,3}(\.\d{3}){2,}/ },
  { name: "precios", pattern: /\bprecios?\b|\bCOP\b|\bvalor(es)? (total|m²|del m²|por m²)/i },
  { name: "la forma de pago", pattern: /\bcuotas?\b|\bsepara(ción|r)?\b|\bfinancia/i },
  { name: "un porcentaje", pattern: /\d\s?%/ },
  {
    name: "servicios que no están en el portafolio",
    pattern: /piscina|gimnasio|vigilancia|c[aá]maras|planta el[eé]ctrica|dom[oó]tica|aire acondicionado|zona infantil/i,
  },
  { name: "escasez o promesas", pattern: /[uú]ltim[ao]s unidades|rentabilidad|garantizad|entrega inmediata|subsidio/i },
];

export const readableText = (html: string): string =>
  html
    .replace(/<!--.*?-->/gs, "")
    .replace(/\s(?:d|src|srcset|sizes|class|viewBox)="[^"]*"/gi, "")
    .replace(/(?:%[0-9a-f]{2})+/gi, (code) => decodeURIComponent(code));

export function assertAllowed(html: string): void {
  const text = readableText(html);
  for (const { name, pattern } of FORBIDDEN) {
    const found = pattern.exec(text);
    if (found)
      throw new Error(
        `La página no puede mencionar ${name}: "…${text.slice(Math.max(0, found.index - 40), found.index + 40)}…"`,
      );
  }
}
