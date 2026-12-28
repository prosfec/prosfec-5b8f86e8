import type { LeadSolar } from "./validacaoFichaSolar";
import { ehFollowupMesaSolar, ehPendenciaMesaSolar } from "./chatEventosEnergia";

export type MotivoFollowupSolar =
  | "contrato_aguardando_assinatura"
  | "proposta_perto_vencimento"
  | "proposta_nao_selecionada"
  | "pendencia_sem_regularizacao";

export const FUSO_REGUA_FOLLOWUP = "America/Araguaina";

export const ROTULO_MOTIVO_FOLLOWUP: Record<MotivoFollowupSolar, string> = {
  proposta_nao_selecionada: "Follow-up: proposta não selecionada",
  contrato_aguardando_assinatura: "Follow-up: contrato aguardando assinatura",
  pendencia_sem_regularizacao: "Follow-up: pendência sem regularização",
  proposta_perto_vencimento: "Follow-up: proposta perto do vencimento",
};

export const TEXTO_FOLLOWUP_ESGOTADO = "Follow-up esgotado — reportar ao ADM";

export interface ConfigReguaFollowup {
  versao: 1;
  revisao: number;
  horarioInicioMin: number; // 09:00 = 540
  horarioFimMin: number; // 17:30 = 1050
  propostaPrimeiroHorasUteis: number; // 4h úteis
  validadePropostaDias: number; // 3 dias
  contratoPrimeiroHoras: number; // 24h
  contratoIntervaloHoras: number; // 48h
  contratoMaximo: number; // 3 cobranças
  pendenciaPrimeiroHorasUteis: number; // 24h úteis (1 dia útil)
  pendenciaSegundoDiasUteis: number; // 3 dias úteis
  pendenciaMaximo: number; // 2 cobranças
}

export interface RegistroMotivoFollowup {
  ancoraEm: string;
  enviados: number;
  ultimoEnvioEm?: string;
}

export interface EstadoFollowupLead {
  ultimoFollowupDia?: string;
  ultimoFollowupEm?: string;
  motivos?: Partial<Record<MotivoFollowupSolar, RegistroMotivoFollowup>>;
}

export interface ResultadoFollowupLead {
  bolinhaAzul: boolean;
  motivo: MotivoFollowupSolar | null;
  rotulo: string | null;
  esgotado: boolean;
  motivoEsgotado: MotivoFollowupSolar | null;
  rotuloEsgotado: string | null;
  ancoraEm: string | null;
  prioridade: number;
  vencidoDesdeMs: number;
}

export function configReguaFollowupInicial(): ConfigReguaFollowup {
  return {
    versao: 1,
    revisao: 0,
    horarioInicioMin: 9 * 60,
    horarioFimMin: 17 * 60 + 30,
    propostaPrimeiroHorasUteis: 4,
    validadePropostaDias: 3,
    contratoPrimeiroHoras: 24,
    contratoIntervaloHoras: 48,
    contratoMaximo: 3,
    pendenciaPrimeiroHorasUteis: 24,
    pendenciaSegundoDiasUteis: 3,
    pendenciaMaximo: 2,
  };
}

function numInteiro(val: unknown, fallback: number, min: number, max: number): number {
  const n = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  const arred = Math.round(n);
  if (arred < min || arred > max) return fallback;
  return arred;
}

export function validarConfigReguaFollowup(raw: unknown): ConfigReguaFollowup {
  const base = configReguaFollowupInicial();
  if (!raw || typeof raw !== "object") return base;
  const o = raw as Record<string, unknown>;
  const inicio = numInteiro(o["horarioInicioMin"], base.horarioInicioMin, 0, 22 * 60);
  const fim = numInteiro(o["horarioFimMin"], base.horarioFimMin, Math.min(inicio + 60, 23 * 60 + 59), 23 * 60 + 59);
  return {
    versao: 1,
    revisao: numInteiro(o["revisao"], 0, 0, 1_000_000),
    horarioInicioMin: inicio,
    horarioFimMin: fim > inicio ? fim : base.horarioFimMin,
    propostaPrimeiroHorasUteis: numInteiro(o["propostaPrimeiroHorasUteis"], base.propostaPrimeiroHorasUteis, 1, 72),
    validadePropostaDias: numInteiro(o["validadePropostaDias"], base.validadePropostaDias, 1, 30),
    contratoPrimeiroHoras: numInteiro(o["contratoPrimeiroHoras"], base.contratoPrimeiroHoras, 1, 168),
    contratoIntervaloHoras: numInteiro(o["contratoIntervaloHoras"], base.contratoIntervaloHoras, 1, 240),
    contratoMaximo: numInteiro(o["contratoMaximo"], base.contratoMaximo, 1, 10),
    pendenciaPrimeiroHorasUteis: numInteiro(o["pendenciaPrimeiroHorasUteis"], base.pendenciaPrimeiroHorasUteis, 1, 168),
    pendenciaSegundoDiasUteis: numInteiro(o["pendenciaSegundoDiasUteis"], base.pendenciaSegundoDiasUteis, 1, 30),
    pendenciaMaximo: numInteiro(o["pendenciaMaximo"], base.pendenciaMaximo, 1, 10),
  };
}

export function formatarMinutosHora(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function parseHoraMinutos(valor: string, fallback: number): number {
  const m = /^(\d{2}):(\d{2})$/.exec(valor.trim());
  if (!m) return fallback;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return fallback;
  return hh * 60 + mm;
}

// America/Araguaina é fixo em UTC-3 (sem horário de verão desde 2019).
const OFFSET_ARAGUAINA_MS = -3 * 60 * 60 * 1000;

interface PartesLocais {
  ano: number;
  mes: number;
  dia: number;
  diaSemana: number; // 0 = dom, 6 = sab
  minutosDia: number;
  chaveDia: string;
}

export function partesAraguaina(data: Date): PartesLocais {
  const local = new Date(data.getTime() + OFFSET_ARAGUAINA_MS);
  const ano = local.getUTCFullYear();
  const mes = local.getUTCMonth() + 1;
  const dia = local.getUTCDate();
  const diaSemana = local.getUTCDay();
  const minutosDia = local.getUTCHours() * 60 + local.getUTCMinutes();
  const chaveDia = `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
  return { ano, mes, dia, diaSemana, minutosDia, chaveDia };
}

function criarDataAraguaina(ano: number, mes: number, dia: number, minutosDia: number): Date {
  const h = Math.floor(minutosDia / 60);
  const m = minutosDia % 60;
  return new Date(Date.UTC(ano, mes - 1, dia, h, m, 0, 0) - OFFSET_ARAGUAINA_MS);
}

export function chaveDiaAraguaina(data: Date): string {
  return partesAraguaina(data).chaveDia;
}

export function estaEmHorarioComercial(data: Date, config: ConfigReguaFollowup): boolean {
  const p = partesAraguaina(data);
  if (p.diaSemana === 0 || p.diaSemana === 6) return false;
  return p.minutosDia >= config.horarioInicioMin && p.minutosDia < config.horarioFimMin;
}

function proximoDiaUtil(ano: number, mes: number, dia: number, passos: number): { ano: number; mes: number; dia: number } {
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  let restantes = passos;
  while (restantes > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) restantes--;
  }
  return { ano: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate() };
}

function ajustarParaDiaUtil(ano: number, mes: number, dia: number): { ano: number; mes: number; dia: number } {
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return { ano: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate() };
}

export function adicionarHorasUteis(inicio: Date, horasUteis: number, config: ConfigReguaFollowup): Date {
  if (horasUteis >= 24 && horasUteis % 24 === 0) {
    return adicionarDiasUteis(inicio, horasUteis / 24, config);
  }
  let restantesMin = Math.round(horasUteis * 60);
  const p = partesAraguaina(inicio);
  let { ano, mes, dia } = p;
  let minuto = p.minutosDia;

  if (p.diaSemana === 0 || p.diaSemana === 6 || minuto >= config.horarioFimMin) {
    const prox = proximoDiaUtil(ano, mes, dia, 1);
    ano = prox.ano; mes = prox.mes; dia = prox.dia;
    minuto = config.horarioInicioMin;
  } else if (minuto < config.horarioInicioMin) {
    minuto = config.horarioInicioMin;
  }

  while (restantesMin > 0) {
    const disponivelHoje = config.horarioFimMin - minuto;
    if (restantesMin <= disponivelHoje) {
      minuto += restantesMin;
      restantesMin = 0;
    } else {
      restantesMin -= disponivelHoje;
      const prox = proximoDiaUtil(ano, mes, dia, 1);
      ano = prox.ano; mes = prox.mes; dia = prox.dia;
      minuto = config.horarioInicioMin;
    }
  }
  return criarDataAraguaina(ano, mes, dia, minuto);
}

export function adicionarDiasUteis(inicio: Date, diasUteis: number, config: ConfigReguaFollowup): Date {
  const p = partesAraguaina(inicio);
  const minutoAlvo = p.diaSemana === 0 || p.diaSemana === 6 || p.minutosDia < config.horarioInicioMin
    ? config.horarioInicioMin
    : Math.min(p.minutosDia, config.horarioFimMin);
  const destino = proximoDiaUtil(p.ano, p.mes, p.dia, Math.max(1, Math.round(diasUteis)));
  return criarDataAraguaina(destino.ano, destino.mes, destino.dia, minutoAlvo);
}

function manhaDoDiaSeguinteUtil(inicio: Date, config: ConfigReguaFollowup): Date {
  const p = partesAraguaina(inicio);
  const prox = proximoDiaUtil(p.ano, p.mes, p.dia, 1);
  return criarDataAraguaina(prox.ano, prox.mes, prox.dia, config.horarioInicioMin);
}

function manhaDoDiaVencimento(inicio: Date, validadeDias: number, config: ConfigReguaFollowup): { inicioDia: Date; fimDia: Date; chaveDia: string } {
  const p = partesAraguaina(inicio);
  const alvo = new Date(Date.UTC(p.ano, p.mes - 1, p.dia + Math.max(1, validadeDias)));
  const util = ajustarParaDiaUtil(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, alvo.getUTCDate());
  const inicioDia = criarDataAraguaina(util.ano, util.mes, util.dia, config.horarioInicioMin);
  const fimDia = criarDataAraguaina(util.ano, util.mes, util.dia, config.horarioFimMin);
  const chaveDia = `${util.ano}-${String(util.mes).padStart(2, "0")}-${String(util.dia).padStart(2, "0")}`;
  return { inicioDia, fimDia, chaveDia };
}

function parseMs(valor: unknown): number {
  if (typeof valor !== "string" || !valor) return 0;
  const t = new Date(valor).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function lerEstadoFollowup(lead: LeadSolar): EstadoFollowupLead {
  const raw = lead["followupEstado"];
  if (!raw || typeof raw !== "object") return {};
  return raw as EstadoFollowupLead;
}

function notasDoLead(lead: LeadSolar): Array<Record<string, unknown>> {
  const raw = lead["anotacoes"];
  if (!Array.isArray(raw)) return [];
  return raw.filter((n): n is Record<string, unknown> => !!n && typeof n === "object");
}

function ultimaRespostaParceiroMs(lead: LeadSolar, notas: Array<Record<string, unknown>>): number {
  let max = parseMs(lead["ultimaMovimentacaoParceiroEm"]);
  for (const n of notas) {
    if (n["papel"] === "parceiro") {
      const ms = parseMs(n["data"]);
      if (ms > max) max = ms;
    }
  }
  return max;
}

function ultimaMudancaEtapaMs(lead: LeadSolar, notas: Array<Record<string, unknown>>): number {
  let max = parseMs(lead["statusAtualizadoEm"]);
  for (const n of notas) {
    const texto = typeof n["texto"] === "string" ? n["texto"] : "";
    if (texto.startsWith("Status atualizado para ")) {
      const ms = parseMs(n["data"]);
      if (ms > max) max = ms;
    }
  }
  return max;
}

function contarFollowupsParaAncora(
  estado: EstadoFollowupLead,
  motivo: MotivoFollowupSolar,
  ancoraEm: string,
  notas: Array<Record<string, unknown>>,
): { enviados: number; ultimoEnvioMs: number } {
  const reg = estado.motivos?.[motivo];
  if (reg && reg.ancoraEm === ancoraEm) {
    return { enviados: Math.max(0, reg.enviados || 0), ultimoEnvioMs: parseMs(reg.ultimoEnvioEm) };
  }
  // Fallback para leads antigos que tiveram followup_mesa gravado sem followupEstado
  const ancoraMs = parseMs(ancoraEm);
  let enviados = 0;
  let ultimoEnvioMs = 0;
  for (const n of notas) {
    if (!ehFollowupMesaSolar(n)) continue;
    const ms = parseMs(n["data"]);
    if (ms > ancoraMs) {
      const mNota = n["motivoFollowup"];
      if (!mNota || mNota === motivo) {
        enviados++;
        if (ms > ultimoEnvioMs) ultimoEnvioMs = ms;
      }
    }
  }
  return { enviados, ultimoEnvioMs };
}

function jaTeveFollowupHoje(estado: EstadoFollowupLead, notas: Array<Record<string, unknown>>, hojeChave: string): boolean {
  if (estado.ultimoFollowupDia === hojeChave) return true;
  for (const n of notas) {
    if (!ehFollowupMesaSolar(n)) continue;
    const ms = parseMs(n["data"]);
    if (ms > 0 && chaveDiaAraguaina(new Date(ms)) === hojeChave) return true;
  }
  return false;
}

const RESULTADO_VAZIO: ResultadoFollowupLead = {
  bolinhaAzul: false,
  motivo: null,
  rotulo: null,
  esgotado: false,
  motivoEsgotado: null,
  rotuloEsgotado: null,
  ancoraEm: null,
  prioridade: 99,
  vencidoDesdeMs: 0,
};

interface CandidatoMotivo {
  motivo: MotivoFollowupSolar;
  prioridade: number; // menor = maior prioridade (1 contrato, 2 proposta, 3 pendencia)
  ancoraEm: string;
  vencido: boolean;
  esgotado: boolean;
  vencidoDesdeMs: number;
}

export function avaliarFollowupLead(
  lead: LeadSolar,
  agora: Date = new Date(),
  config: ConfigReguaFollowup = configReguaFollowupInicial(),
): ResultadoFollowupLead {
  const status = String(lead["status"] || "novo");
  if (status === "concluido" || status === "arquivado" || status === "cancelado") {
    return RESULTADO_VAZIO;
  }

  const agoraMs = agora.getTime();
  const notas = notasDoLead(lead);
  const estado = lerEstadoFollowup(lead);
  const respostaParceiroMs = ultimaRespostaParceiroMs(lead, notas);
  const mudancaEtapaMs = ultimaMudancaEtapaMs(lead, notas);
  const candidatos: CandidatoMotivo[] = [];

  // 1. Contrato aguardando assinatura (prioridade 1)
  if (status === "contrato_enviado") {
    let linkMs = 0;
    let linkIso = "";
    for (const n of notas) {
      if (typeof n["linkAssinatura"] === "string" && n["linkAssinatura"]) {
        const ms = parseMs(n["data"]);
        if (ms > linkMs) { linkMs = ms; linkIso = String(n["data"]); }
      }
    }
    if (!linkMs) {
      const fallbackIso = String(lead["statusAtualizadoEm"] || lead["ultimaMovimentacaoMesaEm"] || lead["atualizadoEm"] || "");
      linkMs = parseMs(fallbackIso);
      linkIso = fallbackIso;
    }
    // Resposta do parceiro após o envio do link zera a contagem/motivo
    if (linkMs > 0 && respostaParceiroMs <= linkMs) {
      const { enviados, ultimoEnvioMs } = contarFollowupsParaAncora(estado, "contrato_aguardando_assinatura", linkIso, notas);
      if (enviados >= config.contratoMaximo) {
        candidatos.push({
          motivo: "contrato_aguardando_assinatura",
          prioridade: 1,
          ancoraEm: linkIso,
          vencido: false,
          esgotado: true,
          vencidoDesdeMs: ultimoEnvioMs || linkMs,
        });
      } else {
        const prazoMs = enviados === 0
          ? linkMs + config.contratoPrimeiroHoras * 3600 * 1000
          : (ultimoEnvioMs || linkMs) + config.contratoIntervaloHoras * 3600 * 1000;
        if (agoraMs >= prazoMs) {
          candidatos.push({
            motivo: "contrato_aguardando_assinatura",
            prioridade: 1,
            ancoraEm: linkIso,
            vencido: true,
            esgotado: false,
            vencidoDesdeMs: prazoMs,
          });
        }
      }
    }
  }

  // 2. Proposta não selecionada / perto do vencimento (prioridade 2)
  if ((status === "novo" || status === "atendimento") && !lead["propostaEnergiaEscolhida"]) {
    let simMs = 0;
    let simIso = "";
    for (const n of notas) {
      if (n["tipo"] === "simulacao") {
        const ms = parseMs(n["data"]);
        if (ms > simMs) { simMs = ms; simIso = String(n["data"]); }
      }
    }
    if (simMs > 0 && respostaParceiroMs <= simMs && mudancaEtapaMs <= simMs) {
      const simDate = new Date(simMs);
      const venc = manhaDoDiaVencimento(simDate, config.validadePropostaDias, config);
      const hojeChave = chaveDiaAraguaina(agora);
      const contVenc = contarFollowupsParaAncora(estado, "proposta_perto_vencimento", simIso, notas);
      const contSel = contarFollowupsParaAncora(estado, "proposta_nao_selecionada", simIso, notas);

      if (hojeChave === venc.chaveDia && agoraMs >= venc.inicioDia.getTime()) {
        if (contVenc.enviados === 0) {
          candidatos.push({
            motivo: "proposta_perto_vencimento",
            prioridade: 2,
            ancoraEm: simIso,
            vencido: true,
            esgotado: false,
            vencidoDesdeMs: venc.inicioDia.getTime(),
          });
        }
      } else if (agoraMs < venc.inicioDia.getTime()) {
        if (contSel.enviados === 0) {
          const prazo1 = adicionarHorasUteis(simDate, config.propostaPrimeiroHorasUteis, config).getTime();
          if (agoraMs >= prazo1) {
            candidatos.push({
              motivo: "proposta_nao_selecionada",
              prioridade: 2,
              ancoraEm: simIso,
              vencido: true,
              esgotado: false,
              vencidoDesdeMs: prazo1,
            });
          }
        } else if (contSel.enviados === 1) {
          const base2 = contSel.ultimoEnvioMs > 0 ? new Date(contSel.ultimoEnvioMs) : simDate;
          const prazo2 = manhaDoDiaSeguinteUtil(base2, config).getTime();
          if (agoraMs >= prazo2) {
            candidatos.push({
              motivo: "proposta_nao_selecionada",
              prioridade: 2,
              ancoraEm: simIso,
              vencido: true,
              esgotado: false,
              vencidoDesdeMs: prazo2,
            });
          }
        }
      }
    }
  }

  // 3. Pendência sem regularização (prioridade 3)
  let pendMs = 0;
  let pendIso = "";
  for (const n of notas) {
    if (ehPendenciaMesaSolar(n)) {
      const ms = parseMs(n["data"]);
      if (ms > pendMs) { pendMs = ms; pendIso = String(n["data"]); }
    }
  }
  if (pendMs > 0 && respostaParceiroMs <= pendMs && mudancaEtapaMs <= pendMs) {
    const pendDate = new Date(pendMs);
    const { enviados, ultimoEnvioMs } = contarFollowupsParaAncora(estado, "pendencia_sem_regularizacao", pendIso, notas);
    if (enviados >= config.pendenciaMaximo) {
      candidatos.push({
        motivo: "pendencia_sem_regularizacao",
        prioridade: 3,
        ancoraEm: pendIso,
        vencido: false,
        esgotado: true,
        vencidoDesdeMs: ultimoEnvioMs || pendMs,
      });
    } else if (enviados === 0) {
      const prazo1 = adicionarHorasUteis(pendDate, config.pendenciaPrimeiroHorasUteis, config).getTime();
      if (agoraMs >= prazo1) {
        candidatos.push({
          motivo: "pendencia_sem_regularizacao",
          prioridade: 3,
          ancoraEm: pendIso,
          vencido: true,
          esgotado: false,
          vencidoDesdeMs: prazo1,
        });
      }
    } else {
      const prazo2 = adicionarDiasUteis(pendDate, config.pendenciaSegundoDiasUteis, config).getTime();
      if (agoraMs >= prazo2) {
        candidatos.push({
          motivo: "pendencia_sem_regularizacao",
          prioridade: 3,
          ancoraEm: pendIso,
          vencido: true,
          esgotado: false,
          vencidoDesdeMs: prazo2,
        });
      }
    }
  }

  candidatos.sort((a, b) => a.prioridade - b.prioridade);
  const esgotadoCand = candidatos.find(c => c.esgotado) || null;
  const vencidoCand = candidatos.find(c => c.vencido) || null;

  const emHorario = estaEmHorarioComercial(agora, config);
  const hojeChave = chaveDiaAraguaina(agora);
  const jaHoje = jaTeveFollowupHoje(estado, notas, hojeChave);
  const mostrarBolinha = !!vencidoCand && emHorario && !jaHoje;

  return {
    bolinhaAzul: mostrarBolinha,
    motivo: mostrarBolinha && vencidoCand ? vencidoCand.motivo : null,
    rotulo: mostrarBolinha && vencidoCand ? ROTULO_MOTIVO_FOLLOWUP[vencidoCand.motivo] : null,
    esgotado: !!esgotadoCand,
    motivoEsgotado: esgotadoCand ? esgotadoCand.motivo : null,
    rotuloEsgotado: esgotadoCand ? TEXTO_FOLLOWUP_ESGOTADO : null,
    ancoraEm: mostrarBolinha && vencidoCand ? vencidoCand.ancoraEm : null,
    prioridade: mostrarBolinha && vencidoCand ? vencidoCand.prioridade : 99,
    vencidoDesdeMs: mostrarBolinha && vencidoCand ? vencidoCand.vencidoDesdeMs : 0,
  };
}

export function registrarFollowupTratado(
  estadoAtual: EstadoFollowupLead | undefined,
  motivo: MotivoFollowupSolar | null,
  ancoraEm: string | null,
  agora: Date = new Date(),
): EstadoFollowupLead {
  const agoraIso = agora.toISOString();
  const hojeChave = chaveDiaAraguaina(agora);
  const motivosAtuais: Partial<Record<MotivoFollowupSolar, RegistroMotivoFollowup>> = {
    ...(estadoAtual?.motivos || {}),
  };
  if (motivo && ancoraEm) {
    const anterior = motivosAtuais[motivo];
    const mesmos = anterior && anterior.ancoraEm === ancoraEm;
    motivosAtuais[motivo] = {
      ancoraEm,
      enviados: (mesmos ? anterior.enviados : 0) + 1,
      ultimoEnvioEm: agoraIso,
    };
  }
  return {
    ultimoFollowupDia: hojeChave,
    ultimoFollowupEm: agoraIso,
    motivos: motivosAtuais,
  };
}

export function zerarFollowupEstado(): EstadoFollowupLead {
  return { motivos: {} };
}