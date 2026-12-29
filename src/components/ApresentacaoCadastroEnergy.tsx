import { ArrowUpRight, Gift, GraduationCap, Handshake, Network, ShieldCheck } from "lucide-react";
import solar from "@/assets/energy-parceria-solar.jpg.asset.json";

const vantagens = [
  { icon: Handshake, titulo: "Você prospecta. A Mesa apoia.", texto: "Conte com a Mesa Solar nas cotações e propostas e acompanhe seus leads e comissões no portal." },
  { icon: Network, titulo: "Cresça com a Minha Rede", texto: "Convide novos parceiros com seu link de indicação e acompanhe sua rede de expansão." },
  { icon: Gift, titulo: "Clube de Benefícios", texto: "Conheça as soluções e serviços do Clube de Benefícios PROSFEC Energy para ampliar suas conexões com clientes." },
  { icon: GraduationCap, titulo: "Prosfec Energy Academy", texto: "Acesse o treinamento dentro do portal e desenvolva seu conhecimento para atuar com energia solar." },
];

export default function ApresentacaoCadastroEnergy() {
  return (
    <aside className="energy-signup-presentation" aria-label="Vantagens de ser parceiro PROSFEC Energy">
      <div className="energy-signup-photo-wrap">
        <img src={solar.url} width={1472} height={1104} fetchPriority="high" alt="Painéis de uma usina solar ao entardecer" className="energy-signup-photo" />
        <div className="energy-signup-photo-shade" />
        <div className="energy-signup-photo-content">
          <span className="energy-signup-eyebrow">PROSFEC ENERGY · PARCERIA COMERCIAL</span>
          <h2>Conecte pessoas.<br />Transforme <em>energia em oportunidades.</em></h2>
          <p>Seu próximo passo começa aqui. Faça parte de uma rede que conecta clientes a soluções de energia solar.</p>
          <span className="energy-signup-free"><ShieldCheck size={16} /> Cadastro gratuito · Sem taxa de adesão</span>
        </div>
        <span className="energy-signup-photo-label"><span /> UM NOVO CAMINHO COM ENERGIA SOLAR <ArrowUpRight size={14} /></span>
      </div>
      <div className="energy-signup-benefits">
        <div className="energy-signup-benefits-heading"><span>UMA PARCERIA, MAIS POSSIBILIDADES</span><p>Você não precisa caminhar sozinho.</p></div>
        <div className="energy-signup-benefit-grid">
          {vantagens.map(({ icon: Icon, titulo, texto }) => (
            <div className="energy-signup-benefit" key={titulo}>
              <span className="energy-signup-benefit-icon"><Icon size={20} strokeWidth={1.6} /></span>
              <div><h3>{titulo}</h3><p>{texto}</p></div>
            </div>
          ))}
        </div>
        <p className="energy-signup-autonomy">Parceria comercial autônoma, sem mensalidade. Comissões conforme as condições dos contratos e das usinas.</p>
      </div>
    </aside>
  );
}