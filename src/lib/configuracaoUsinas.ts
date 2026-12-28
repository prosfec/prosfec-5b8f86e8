import { DETALHE_121, DISTRIBUIDORAS, TABELA_121, USINAS, type Disponibilidade, type DistribuidoraId, type Usina } from "./catalogoUsinas";
import type { CicloPagamentoEnergia } from "./comissoesEnergia";

/** pct = desconto sem fidelidade; f12/f24 = descontos opcionais com fidelidade de 12/24 meses. */
export interface FaixaDesconto { de: number; ate: number | null; pct: number; maximo: number; detalhe: string; f12?: number; f24?: number }
export interface AtendimentoUsina { distribuidora: DistribuidoraId; disponibilidade: Disponibilidade | null; faixas: FaixaDesconto[] }
export interface ComissaoUsina {
  tipo: "fixa" | "escalonada"; pct: number;
  faixas: { ate: number | null; pct: number; antecipacaoPct?: number }[];
  ciclo: CicloPagamentoEnergia; criterio?: "kwh" | "reais";
  minimo?: number; antecipacaoPct?: number; recorrenciaPct?: number; versaoModelo?: 2;
}
export const comissaoUsina121 = (): ComissaoUsina => ({
  tipo: "escalonada", criterio: "kwh", minimo: 250, pct: 30,
  faixas: [{ ate: 5000, pct: 30, antecipacaoPct: 10 }, { ate: 10000, pct: 35, antecipacaoPct: 15 }, { ate: null, pct: 40, antecipacaoPct: 20 }],
  recorrenciaPct: 1, ciclo: "quinzenal", versaoModelo: 2,
});

/** Discount table for 121 by distributor, consumption band and loyalty term. */
export const atendimentosUsina121 = (): AtendimentoUsina[] => DISTRIBUIDORAS.flatMap(d => {
  const tabela = TABELA_121[d.id];
  return tabela ? [{ distribuidora: d.id, disponibilidade: null, faixas: tabela.map(([de, ate, pct, f12, f24]) => ({
    de, ate, pct, maximo: Math.max(pct, f12 ?? 0, f24 ?? 0), detalhe: DETALHE_121,
    ...(f12 !== undefined ? { f12 } : {}), ...(f24 !== undefined ? { f24 } : {}),
  })) }] : [];
});

/** Upgrade only the pre-model commission and discount table for 121, without changing other commercial conditions. */
export function atualizarModeloComissao121(c: CatalogoUsinas): CatalogoUsinas {
  return { ...c, usinas: c.usinas.map(u => {
    if (u.id !== "121" && u.nome !== "Usina 121") return u;
    let v = u;
    if (v.comissao.versaoModelo !== 2) v = { ...v, comissao: comissaoUsina121() };
    if (v.versaoDescontos !== 2) v = { ...v, atendimentos: atendimentosUsina121(), versaoDescontos: 2 };
    return v;
  }) };
}
export interface ConfigUsina {
  id: string; nome: string; ativa: boolean; consumoMinimo: number; faturaMinima: number;
  aceitaPlaca: boolean; excedenteMinimo: number; fatura: string; mensalidade: string;
  serasa: string; tarifa: "com" | "sem"; regras: string;
  comissao: ComissaoUsina; atendimentos: AtendimentoUsina[]; versaoDescontos?: 2;
  /** Marks a plant already aligned with the official conditions sheet, so later admin edits are never overwritten. */
  versaoCondicoes?: 1;
}
export interface CatalogoUsinas { versao: 1; revisao: number; usinas: ConfigUsina[] }

// All existing discontinuities, including exclusive upper limits, are retained.
const LIMITES_LEGADOS = [0, 1000, 2000, 3001, 5000, 5001, 10000];
export function catalogoInicial(): CatalogoUsinas {
  return { versao: 1, revisao: 0, usinas: USINAS.map(u => {
    const numero = Number(u.nome.replace(/\D/g, ""));
    return {
      id: String(numero), nome: u.nome, ativa: true, consumoMinimo: u.consumoMinimo,
      faturaMinima: u.faturaMinima || 0, aceitaPlaca: u.placa.aceita,
      excedenteMinimo: u.placa.aceita ? u.placa.excedenteMinimo : 0,
      fatura: u.fatura, mensalidade: "Conforme consumo", serasa: u.serasa, tarifa: u.tarifa, regras: u.regras,
      comissao: numero === 121 ? comissaoUsina121() : {
        tipo: "fixa", pct: numero === 120 ? 25 : 40, faixas: [],
        ciclo: numero === 120 ? "mensal_25" : "semanal",
      },
      ...(numero === 121 ? { versaoDescontos: 2 as const } : {}),
      versaoCondicoes: 1 as const,
      atendimentos: numero === 121 ? atendimentosUsina121() : DISTRIBUIDORAS.flatMap(d => {
        if (!u.desconto(d.id, 0)) return [];
        const faixas: FaixaDesconto[] = [];
        for (const [i, de] of LIMITES_LEGADOS.entries()) {
          const v = u.desconto(d.id, de);
          if (!v) continue;
          const ate = LIMITES_LEGADOS[i + 1] ?? null;
          const anterior = faixas[faixas.length - 1];
          if (anterior && anterior.pct === v.pct && anterior.maximo === (v.maximo ?? v.pct) && anterior.detalhe === v.detalhe) anterior.ate = ate;
          else faixas.push({ de, ate, pct: v.pct, maximo: v.maximo ?? v.pct, detalhe: v.detalhe });
        }
        return [{ distribuidora: d.id, disponibilidade: u.disponibilidade?.[d.id] ?? null, faixas }];
      }),
    };
  }) };
}

/** Distributors kept exactly as saved when the official sheet is applied: the owner decided nothing is removed from these plants. */
const DISTRIBUIDORAS_PRESERVADAS: Record<string, DistribuidoraId[]> = { "120": ["energisa-ms", "enel-rj"] };

/**
 * Applies the official conditions sheet once to a saved catalog. Commission, cycle, status, name and any
 * distributor outside the sheet stay as saved; the marker keeps later admin edits from being overwritten.
 */
export function atualizarCondicoesOficiais(c: CatalogoUsinas): CatalogoUsinas {
  const oficiais = new Map(catalogoInicial().usinas.map(u => [u.id, u]));
  return { ...c, usinas: c.usinas.map(u => {
    const o = oficiais.get(u.id);
    if (!o || u.versaoCondicoes === 1) return u;
    const marcada = { ...u, versaoCondicoes: 1 as const };
    if (u.id === "26") return { ...marcada, regras: u.regras.replaceAll("BM Energia", "Prosfec Energy") };
    if (!["28", "102", "120", "121"].includes(u.id)) return marcada;
    const preservadas = DISTRIBUIDORAS_PRESERVADAS[u.id] ?? [];
    const salvos = new Map(u.atendimentos.map(a => [a.distribuidora, a]));
    const naPlanilha = new Set(o.atendimentos.map(a => a.distribuidora));
    const atendimentos = [
      ...o.atendimentos.flatMap(a => {
        const salvo = salvos.get(a.distribuidora);
        if (preservadas.includes(a.distribuidora)) return salvo ? [salvo] : [];
        return [{ ...a, disponibilidade: salvo?.disponibilidade ?? a.disponibilidade }];
      }),
      ...u.atendimentos.filter(a => !naPlanilha.has(a.distribuidora)),
    ];
    if (u.id === "120") return { ...marcada, atendimentos, serasa: o.serasa, regras: o.regras };
    if (u.id === "121") return {
      ...marcada, atendimentos, consumoMinimo: o.consumoMinimo, aceitaPlaca: o.aceitaPlaca, excedenteMinimo: o.excedenteMinimo,
      fatura: o.fatura, serasa: o.serasa, tarifa: o.tarifa, regras: o.regras,
    };
    return { ...marcada, atendimentos };
  }) };
}

export function usinasDoCatalogo(catalogo: CatalogoUsinas): Usina[] {
  return catalogo.usinas.filter(u => u.ativa).map(u => ({
    nome: u.nome, consumoMinimo: u.consumoMinimo, faturaMinima: u.faturaMinima,
    placa: u.aceitaPlaca ? { aceita: true, excedenteMinimo: u.excedenteMinimo } : { aceita: false },
    fatura: u.fatura, mensalidade: u.mensalidade, regras: u.regras, serasa: u.serasa, tarifa: u.tarifa,
    disponibilidade: Object.fromEntries(u.atendimentos.filter(a => a.disponibilidade).map(a => [a.distribuidora, a.disponibilidade])),
    desconto: (d, consumo) => {
      const f = u.atendimentos.find(a => a.distribuidora === d)?.faixas.find(f => consumo >= f.de && (f.ate === null || consumo < f.ate));
      return f ? { pct: f.pct, maximo: f.maximo, detalhe: f.detalhe, ...(f.f12 !== undefined ? { f12: f.f12 } : {}), ...(f.f24 !== undefined ? { f24: f.f24 } : {}) } : null;
    },
  }));
}

export function validarCatalogo(c: CatalogoUsinas): void {
  const erro = (msg: string): never => { throw new Error(msg); };
  const numero = (n: number, rotulo: string, max = Number.MAX_SAFE_INTEGER) => {
    if (!Number.isFinite(n) || n < 0 || n > max) erro(`${rotulo}: informe um número entre 0 e ${max}.`);
  };
  const texto = (t: string, rotulo: string, max = 10000) => { if (typeof t !== "string" || !t.trim() || t.length > max) erro(`${rotulo}: preencha o campo (até ${max} caracteres).`); };
  if (c.versao !== 1 || !Number.isInteger(c.revisao) || c.revisao < 0 || !Array.isArray(c.usinas) || c.usinas.length > 100) erro("Catálogo inválido ou acima de 100 usinas.");
  const ids = new Set<string>(), nomes = new Set<string>();
  for (const u of c.usinas) {
    texto(u.id, "Identificação", 100); texto(u.nome, "Nome da usina", 200);
    const nome = u.nome.trim().toLocaleLowerCase("pt-BR");
    if (ids.has(u.id) || nomes.has(nome)) erro("Já existe uma usina com este nome ou identificação.");
    ids.add(u.id); nomes.add(nome);
    if (typeof u.ativa !== "boolean" || typeof u.aceitaPlaca !== "boolean") erro("Status da usina inválido.");
    numero(u.consumoMinimo, "Consumo mínimo"); numero(u.faturaMinima, "Fatura mínima"); numero(u.excedenteMinimo, "Excedente mínimo");
    texto(u.fatura, "Tipo de fatura", 200); texto(u.mensalidade, "Mensalidade", 200); texto(u.serasa, "Análise de crédito", 300); texto(u.regras, "Regras operacionais");
    if (!["com", "sem"].includes(u.tarifa)) erro("Selecione a regra tarifária.");
    if (!["fixa", "escalonada"].includes(u.comissao.tipo) || !["mensal_20", "mensal_25", "semanal", "quinzenal"].includes(u.comissao.ciclo)) erro("Comissão ou ciclo inválido.");
    numero(u.comissao.pct, "Comissão (%)", 100);
    if (u.comissao.criterio !== undefined && !["kwh", "reais"].includes(u.comissao.criterio)) erro("Critério de comissão inválido.");
    if (u.comissao.versaoModelo !== undefined && u.comissao.versaoModelo !== 2) erro("Versão de comissão inválida.");
    if (u.versaoDescontos !== undefined && u.versaoDescontos !== 2) erro("Versão de descontos inválida.");
    if (u.versaoCondicoes !== undefined && u.versaoCondicoes !== 1) erro("Versão das condições inválida.");
    numero(u.comissao.minimo ?? 0, "Mínimo da comissão");
    numero(u.comissao.antecipacaoPct ?? 0, "Antecipação (%)", 100);
    numero(u.comissao.recorrenciaPct ?? 0, "Recorrência (%)", 100);
    if (u.comissao.tipo === "escalonada") {
      if (!u.comissao.faixas.length || u.comissao.faixas.length > 50) erro("Cadastre as faixas da comissão.");
      let anterior = u.comissao.minimo ?? 0;
      u.comissao.faixas.forEach((f, i) => {
        numero(f.pct, "Comissão da faixa (%)", 100);
        numero(f.antecipacaoPct ?? 0, "Antecipação da faixa (%)", 100);
        if (i === u.comissao.faixas.length - 1) { if (f.ate !== null) erro("A última faixa da comissão deve ser sem limite."); }
        else { if (f.ate === null || !Number.isFinite(f.ate) || f.ate <= anterior) return erro("Os limites de comissão devem ser crescentes."); anterior = f.ate; }
      });
    }
    if (!Array.isArray(u.atendimentos) || !u.atendimentos.length) erro("Selecione pelo menos uma distribuidora.");
    const distribuidoras = new Set<string>();
    for (const a of u.atendimentos) {
      if (!DISTRIBUIDORAS.some(d => d.id === a.distribuidora) || distribuidoras.has(a.distribuidora)) erro("Distribuidora inválida ou duplicada.");
      distribuidoras.add(a.distribuidora);
      if (a.disponibilidade !== null && !["Alta", "Média", "Baixa"].includes(a.disponibilidade)) erro("Disponibilidade inválida.");
      if (!Array.isArray(a.faixas) || !a.faixas.length || a.faixas.length > 50) erro("Cadastre as faixas de desconto.");
      // The first band may start above 0 kWh: below it the plant does not serve that distributor.
      let inicio = a.faixas[0]?.de ?? 0;
      a.faixas.forEach((f, i) => {
        numero(f.de, "Início da faixa"); numero(f.pct, "Desconto (%)", 99.99); numero(f.maximo, "Desconto máximo (%)", 99.99); texto(f.detalhe, "Detalhe do desconto", 1000);
        if (f.f12 !== undefined) numero(f.f12, "Desconto com 12 meses de fidelidade (%)", 99.99);
        if (f.f24 !== undefined) numero(f.f24, "Desconto com 24 meses de fidelidade (%)", 99.99);
        if (f.maximo < Math.max(f.pct, f.f12 ?? 0, f.f24 ?? 0) || f.de !== inicio) erro("As faixas de desconto devem ser contínuas e o máximo não pode ser menor que os descontos da faixa.");
        if (i === a.faixas.length - 1) { if (f.ate !== null) erro("A última faixa de desconto deve ser sem limite."); }
        else { if (f.ate === null || !Number.isFinite(f.ate) || f.ate <= f.de) return erro("Informe limites de consumo crescentes."); inicio = f.ate; }
      });
    }
  }
  // Stay comfortably below Firestore's 1 MiB document limit.
  if (new TextEncoder().encode(JSON.stringify(c)).length > 800000) erro("Catálogo muito grande para salvar; reduza os textos ou as faixas.");
}

export function atualizarUsina(c: CatalogoUsinas, usina: ConfigUsina): CatalogoUsinas {
  const existe = c.usinas.some(u => u.id === usina.id);
  const proximo: CatalogoUsinas = { ...c, revisao: c.revisao + 1, usinas: existe ? c.usinas.map(u => u.id === usina.id ? usina : u) : [...c.usinas, usina] };
  validarCatalogo(proximo);
  return proximo;
}