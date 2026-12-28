import { doc, getDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  catalogoMensagensRapidasInicial,
  documentoMensagensRapidas,
  type CategoriaMensagemMesa,
  removerItemMensagemRapida,
  salvarItemMensagemRapida,
  validarCatalogoMensagensRapidas,
  type CatalogoMensagensRapidas,
} from "./chatEventosEnergia";

const referencia = (categoria: CategoriaMensagemMesa) => doc(db, "configuracoes", documentoMensagensRapidas(categoria));

export async function carregarMensagensRapidasPendencia(categoria: CategoriaMensagemMesa = "pendencia"): Promise<CatalogoMensagensRapidas> {
  const snap = await getDoc(referencia(categoria));
  return snap.exists() ? validarCatalogoMensagensRapidas(snap.data()) : catalogoMensagensRapidasInicial();
}

export async function salvarMensagemRapidaPendencia(
  entrada: { id?: string; titulo: string; texto: string },
  revisao: number,
  categoria: CategoriaMensagemMesa = "pendencia",
): Promise<CatalogoMensagensRapidas> {
  const usuario = auth.currentUser;
  if (!usuario) throw new Error("Entre novamente para salvar a mensagem rápida.");
  return runTransaction(db, async transaction => {
    const ref = referencia(categoria);
    const snap = await transaction.get(ref);
    const atual = snap.exists() ? validarCatalogoMensagensRapidas(snap.data()) : catalogoMensagensRapidasInicial();
    if (atual.revisao !== revisao) throw new Error("Outro administrador atualizou as mensagens rápidas. Reabra a lista antes de salvar.");
    const proximo = salvarItemMensagemRapida(atual, entrada);
    transaction.set(ref, { ...proximo, atualizadoEm: serverTimestamp(), atualizadoPor: usuario.uid });
    return proximo;
  });
}

export async function excluirMensagemRapidaPendencia(id: string, revisao: number, categoria: CategoriaMensagemMesa = "pendencia"): Promise<CatalogoMensagensRapidas> {
  const usuario = auth.currentUser;
  if (!usuario) throw new Error("Entre novamente para excluir a mensagem rápida.");
  return runTransaction(db, async transaction => {
    const ref = referencia(categoria);
    const snap = await transaction.get(ref);
    const atual = snap.exists() ? validarCatalogoMensagensRapidas(snap.data()) : catalogoMensagensRapidasInicial();
    if (atual.revisao !== revisao) throw new Error("Outro administrador atualizou as mensagens rápidas. Reabra a lista antes de excluir.");
    const proximo = removerItemMensagemRapida(atual, id);
    transaction.set(ref, { ...proximo, atualizadoEm: serverTimestamp(), atualizadoPor: usuario.uid });
    return proximo;
  });
}