import { DISTRIBUIDORAS, USINAS, type Disponibilidade, type DistribuidoraId, type Usina } from "./catalogoUsinas";
import type { CicloPagamentoEnergia } from "./comissoesEnergia";

export interface FaixaDesconto { de: number; ate: number | null; pct: number; maximo: number; detalhe: string }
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

/** Upgrade only the pre-model commission for 121, without changing other commercial conditions. */
export function atualizarModeloComissao121(c: CatalogoUsinas): CatalogoUsinas {
  return { ...c, usinas: c.usinas.map(u => (u.id === "121" || u.nome === "Usina 121") && u.comissao.versaoModelo !== 2
    ? { ...u, comissao: comissaoUsina121() } : u) };
}
export interface ConfigUsina {
  id: string; nome: string; ativa: boolean; consumoMinimo: number; faturaMinima: number;
  aceitaPlaca: boolean; excedenteMinimo: number; fatura: string; mensalidade: string;
  serasa: string; tarifa: "com" | "sem"; regras: string;
  comissao: ComissaoUsina; atendimentos: AtendimentoUsina[];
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
      atendimentos: DISTRIBUIDORAS.flatMap(d => {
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

export function usinasDoCatalogo(catalogo: CatalogoUsinas): Usina[] {
  return catalogo.usinas.filter(u => u.ativa).map(u => ({
    nome: u.nome, consumoMinimo: u.consumoMinimo, faturaMinima: u.faturaMinima,
    placa: u.aceitaPlaca ? { aceita: true, excedenteMinimo: u.excedenteMinimo } : { aceita: false },
    fatura: u.fatura, mensalidade: u.mensalidade, regras: u.regras, serasa: u.serasa, tarifa: u.tarifa,
    disponibilidade: Object.fromEntries(u.atendimentos.filter(a => a.disponibilidade).map(a => [a.distribuidora, a.disponibilidade])),
    desconto: (d, consumo) => {
      const f = u.atendimentos.find(a => a.distribuidora === d)?.faixas.find(f => consumo >= f.de && (f.ate === null || consumo < f.ate));
      return f ? { pct: f.pct, maximo: f.maximo, detalhe: f.detalhe } : null;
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
      let inicio = 0;
      a.faixas.forEach((f, i) => {
        numero(f.de, "Início da faixa"); numero(f.pct, "Desconto (%)", 99.99); numero(f.maximo, "Desconto máximo (%)", 99.99); texto(f.detalhe, "Detalhe do desconto", 1000);
        if (f.maximo < f.pct || f.de !== inicio) erro("As faixas de desconto devem ser contínuas e o máximo não pode ser menor que o desconto.");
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