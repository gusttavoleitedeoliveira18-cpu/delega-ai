export const FUSO = "America/Bahia";

/** Data de hoje (AAAA-MM-DD) no fuso da empresa. */
export function hojeISO(agora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

export function diaDaSemana(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" }).format(
    new Date(`${iso}T12:00:00Z`),
  );
}

export function somarDias(iso: string, dias: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function diferencaDias(isoA: string, isoB: string) {
  const a = Date.parse(`${isoA}T12:00:00Z`);
  const b = Date.parse(`${isoB}T12:00:00Z`);
  return Math.round((a - b) / 86_400_000);
}

/** "sex., 12 de dez." */
export function formatarData(iso: string) {
  if (!iso) return "Sem prazo";
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));
}

export function formatarDataHora(isoCompleto: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoCompleto));
}

/** Texto relativo do prazo: "vence hoje", "em 3 dias", "atrasada há 2 dias". */
export function prazoRelativo(prazo: string, hoje: string) {
  const d = diferencaDias(prazo, hoje);
  if (d === 0) return { texto: "vence hoje", tom: "alerta" as const };
  if (d === 1) return { texto: "vence amanhã", tom: "alerta" as const };
  if (d > 1) return { texto: `em ${d} dias`, tom: "neutro" as const };
  if (d === -1) return { texto: "atrasada há 1 dia", tom: "perigo" as const };
  return { texto: `atrasada há ${-d} dias`, tom: "perigo" as const };
}

/** "março de 2022" a partir de "2022-03". */
export function formatarDesde(aaaamm: string) {
  const [a, m] = aaaamm.split("-");
  const mes = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(new Date(`${a}-${m}-15T12:00:00Z`));
  return `${mes} de ${a}`;
}
