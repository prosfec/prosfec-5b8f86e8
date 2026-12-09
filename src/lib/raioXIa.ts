/** Raio-X de Precisão com IA: tipos e validação (compartilhado entre servidor e navegador). */

export interface CargaRaioXIa { nome: string; percentual: number; detalhe: string }

export interface RaioXIa {
  segmento: string;
  perfilOperacional: string;
  kwhMin: number;
  kwhMax: number;
  cargas: CargaRaioXIa[];
  pontoCritico: string;
  argumento: string;
  premissas: string[];
  confianca: "alta" | "media" | "baixa";
  geradoEm: string;
}

const txt = (v: unknown, max = 600): string => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : Number.NaN);

/** Valida e normaliza a resposta do modelo. Retorna null quando não é utilizável. */
export function normalizarRaioXIa(bruto: unknown, geradoEm: string): RaioXIa | null {
  if (!bruto || typeof bruto !== "object") return null;
  const o = bruto as Record<string, unknown>;
  let kMin = Math.round(num(o["kwhMin"]));
  let kMax = Math.round(num(o["kwhMax"]));
  if (!Number.isFinite(kMin) || !Number.isFinite(kMax) || kMin <= 0 || kMax <= 0) return null;
  if (kMin > kMax) [kMin, kMax] = [kMax, kMin];
  if (kMax > 2_000_000) return null;

  const cargasBrutas = Array.isArray(o["cargas"]) ? o["cargas"] : [];
  const cargas: CargaRaioXIa[] = [];
  for (const c of cargasBrutas.slice(0, 6)) {
    if (!c || typeof c !== "object") continue;
    const r = c as Record<string, unknown>;
    const nome = txt(r["nome"], 60);
    const p = Math.round(num(r["percentual"]));
    if (!nome || !Number.isFinite(p) || p <= 0) continue;
    cargas.push({ nome, percentual: Math.min(100, p), detalhe: txt(r["detalhe"], 160) });
  }
  // Reescala para somar 100%.
  const soma = cargas.reduce((s, c) => s + c.percentual, 0);
  if (soma > 0 && soma !== 100) {
    cargas.forEach((c) => { c.percentual = Math.max(1, Math.round((c.percentual / soma) * 100)); });
    const dif = 100 - cargas.reduce((s, c) => s + c.percentual, 0);
    const maior = cargas.reduce((a, b) => (b.percentual > a.percentual ? b : a), cargas[0]!);
    maior.percentual += dif;
  }

  const conf = o["confianca"];
  const segmento = txt(o["segmento"], 80);
  if (!segmento) return null;
  return {
    segmento,
    perfilOperacional: txt(o["perfilOperacional"], 300),
    kwhMin: kMin,
    kwhMax: kMax,
    cargas,
    pontoCritico: txt(o["pontoCritico"], 400),
    argumento: txt(o["argumento"], 600),
    premissas: (Array.isArray(o["premissas"]) ? o["premissas"] : []).map((p) => txt(p, 160)).filter(Boolean).slice(0, 5),
    confianca: conf === "alta" || conf === "media" || conf === "baixa" ? conf : "media",
    geradoEm,
  };
}

/** Chave estável do estabelecimento para reaproveitar uma análise já feita. */
export function chaveRaioXIa(place: { id?: string; nome?: string; endereco?: string }): string {
  const base = (place.id || `${place.nome || ""}|${place.endereco || ""}`).toLowerCase();
  return base.replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 120);
}
