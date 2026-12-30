// Geração e encerramento do link do cliente pelo parceiro ou pela Mesa (Firestore do painel).
import { doc, runTransaction } from "firebase/firestore";
import { auth, db } from "../firebase";
import { impedimentoLinkCliente, linkClienteAtivo } from "./chatClienteEnergia";

function novoCodigo(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
}

/** Devolve o link ativo do atendimento; cria um novo quando não há ou quando `substituir` invalida o anterior. */
export async function gerarLinkClienteEnergia(leadId: string, substituir = false): Promise<Record<string, unknown>> {
  await auth.authStateReady();
  if (!auth.currentUser) throw new Error("Entre novamente para continuar.");
  const uid = auth.currentUser.uid;
  return runTransaction(db, async tx => {
    const r = doc(db, "leads_energia", leadId);
    const snap = await tx.get(r);
    if (!snap.exists()) throw new Error("Lead não encontrado.");
    const lead = snap.data();
    const impedimento = impedimentoLinkCliente(lead);
    if (impedimento) throw new Error(impedimento);
    if (!substituir && linkClienteAtivo(lead)) return { linkCliente: lead["linkCliente"] };
    const agora = new Date().toISOString();
    const updates = { linkCliente: { codigo: novoCodigo(), ativo: true, criadoEm: agora, criadoPor: uid }, linkClienteTentativas: { inicio: agora, total: 0 } };
    tx.update(r, updates);
    return updates;
  });
}

export async function encerrarLinkClienteEnergia(leadId: string): Promise<Record<string, unknown>> {
  await auth.authStateReady();
  if (!auth.currentUser) throw new Error("Entre novamente para continuar.");
  return runTransaction(db, async tx => {
    const r = doc(db, "leads_energia", leadId);
    const snap = await tx.get(r);
    if (!snap.exists()) throw new Error("Lead não encontrado.");
    const atual = snap.data()["linkCliente"];
    if (!atual || atual.ativo !== true) return { linkCliente: atual ?? null };
    const updates = { linkCliente: { ...atual, ativo: false, encerradoEm: new Date().toISOString() } };
    tx.update(r, updates);
    return updates;
  });
}
