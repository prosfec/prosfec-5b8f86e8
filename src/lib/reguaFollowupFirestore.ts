import { doc, getDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  configReguaFollowupInicial,
  validarConfigReguaFollowup,
  type ConfigReguaFollowup,
} from "./reguaFollowupEnergia";

export const DOC_REGUA_FOLLOWUP = "regua_followup_energia";
const referencia = () => doc(db, "configuracoes", DOC_REGUA_FOLLOWUP);

export async function carregarConfigReguaFollowup(): Promise<ConfigReguaFollowup> {
  const snap = await getDoc(referencia());
  return snap.exists() ? validarConfigReguaFollowup(snap.data()) : configReguaFollowupInicial();
}

export async function salvarConfigReguaFollowup(
  entrada: Omit<ConfigReguaFollowup, "versao" | "revisao">,
  revisao: number,
): Promise<ConfigReguaFollowup> {
  const usuario = auth.currentUser;
  if (!usuario) throw new Error("Entre novamente para salvar a régua de follow-up.");
  return runTransaction(db, async transaction => {
    const ref = referencia();
    const snap = await transaction.get(ref);
    const atual = snap.exists() ? validarConfigReguaFollowup(snap.data()) : configReguaFollowupInicial();
    if (atual.revisao !== revisao) {
      throw new Error("Outro administrador atualizou a régua de follow-up. Reabra a configuração antes de salvar.");
    }
    const proximo = validarConfigReguaFollowup({ ...entrada, revisao: atual.revisao + 1 });
    transaction.set(ref, { ...proximo, atualizadoEm: serverTimestamp(), atualizadoPor: usuario.uid });
    return proximo;
  });
}