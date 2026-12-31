# Roadmap

- [x] Chat Operacional do dossiê abre já nas últimas mensagens (ADM e parceiro) e acompanha mensagens novas, sem puxar de volta quem subiu para reler
- [ ] Conferir a abertura do chat com contas reais ADM/parceiro — sem sessão Firebase disponível

- [x] Aplicar vidro discreto no CRM Energy ADM/parceiro: quadro, cards, dossiê, chat interno e janelas secundárias
- [x] Conferir componentes reais com dados fictícios no computador/celular, temas claro/escuro, sobreposição e isolamento do chat do cliente; 245 testes passaram
- [ ] Conferir o acabamento dentro de sessões reais ADM/parceiro — sem sessão Firebase disponível

- [x] Criar link do cliente no mesmo Chat Operacional: e-mail, ficha, documentos pendentes e seleção da proposta
- [x] E-mail obrigatório em novo lead e botão Link do cliente/Nota interna nos painéis ADM e parceiro
- [x] Finalizar proteções de concorrência, 245 testes, navegador desktop/mobile com dados simulados e entrega das regras completas + guia
- [ ] Publicar as novas regras do Firestore no console — ação do usuário
- [ ] Conferir envio e seleção com contas reais ADM/parceiro/cliente — depende da publicação das regras e de sessão Firebase

- [x] Valorizar somente o cadastro Energy com imagem solar e vantagens, Clube de Benefícios e Academy, sem alterar login nem cadastro
- [x] Conferir apresentação, imagem, formulário, aceite e retorno ao login no computador/celular; 230 testes passaram

- [x] Criar a entrada exclusiva `/parceiro-energy`, redirecionar `/representantecomercial` e `/corretor-energia` mantendo o convite e unificar o perfil em Parceiro Comercial
- [x] Testar perfil único, atualização dos cadastros antigos e link de convite (230 testes); conferir a página no computador e celular
- [ ] Clicar em **Atualizar perfis antigos** (Leads Energia, só ADM) para regravar os cadastros antigos como Parceiro Comercial — ação do ADM com conta real

- [x] Implementar bolinha azul de follow-up vencido no Kanban ADM, régua configurável (`configuracoes/regua_followup_energia`), baixa automática ao enviar Follow-up e mescla não destrutiva dos 16 modelos de Pendência e 5 de Follow-up
- [x] Validar regras de horário comercial, prazos, prioridades, limite diário, esgotamento e modelos oficiais (219 testes) + conferência visual isolada (desktop/mobile, claro/escuro)
- [ ] Conferir sinalização da bolinha azul, baixa e edição da régua com conta ADM real — sem sessão Firebase disponível

- [x] Adicionar Follow-up azul com modelos separados, envio direto e botões espaçados
- [x] Testar eventos e persistência simulada dos modelos (209 testes); conferir cards e botões isolados no computador/celular, claro/escuro
- [ ] Conferir gravação do Follow-up com contas reais ADM/parceiro — sem sessão Firebase disponível

- [x] Atualizar regras e descontos das 7 usinas pelo informativo oficial (PDF), no padrão e no catálogo já salvo, mantendo Energisa MS e Enel RJ na 120, comissões e ciclos
- [x] Testar catálogo novo, catálogo antigo salvo e catálogo editado depois (198 testes)
- [ ] Conferir a aba Usinas e uma recomendação na Mesa com a conta ADM real — sem sessão Firebase disponível

- [x] Minha Rede: janela Comissões e Ciclos da Rede com saque do bônus de 5% por ciclo e liquidação ADM separada
- [x] Testar calendário do bônus de rede (187 testes) e a janela isolada no computador/celular
- [ ] Publicar as regras Firebase com o saque do bônus de rede — ação do usuário no Console; não exercitadas no emulador
- [ ] Conferir saque e liquidação do bônus de rede com contas reais ADM/indicador — sem sessão Firebase disponível

- [x] Integrar calendário único dos três ciclos, preservando fechamentos antigos no mensal
- [x] Criar resumo financeiro flutuante do parceiro e separar liquidação ADM por ciclo
- [x] Testar calendários, rolagem, bloqueios e saldos (184 testes); conferir janela financeira isolada desktop/celular
- [ ] Publicar regras Firebase de janelas e vínculo dos saques — ação do usuário no Console; não exercitadas no emulador
- [ ] Conferir novos fechamentos, solicitação e liquidação com contas reais ADM/parceiro — sem sessão Firebase disponível

- [x] Adicionar Prosfec Energy Academy abaixo de Minha Rede, incorporando o Netlify sob demanda e sem abertura externa
- [x] Conferir a janela com o site real do Netlify no computador e celular; 170 testes passando e build OK
- [ ] Conferir o botão no portal com uma sessão real de parceiro — sem sessão Firebase disponível

- [x] Remover o seletor “Nível da Empresa” da busca e classificar as tags de porte só por categoria e palavras-chave (avaliações apenas no Prestador)
- [ ] Conferir a busca sem seletor e as tags com conta de parceiro real — sem sessão Firebase disponível

- [x] Trocar o botão por “Pesquisar CNPJ” e remover a descoberta de CNPJ por IA, preservando Receita e Raio-X
- [x] Validar pesquisa lateral/nova aba, fallback de bloqueio e verificações do código — 167 testes passando e build OK
- [ ] Conferir o botão no Painel de Oportunidades com conta de parceiro real — sem sessão Firebase disponível

- [x] Atualizar Usina 121 e suportar adesão, antecipação e recorrência configuráveis em todas as usinas
- [x] Testar faixas, base comum e compatibilidade do catálogo (158 testes; formulário isolado desktop/celular)
- [ ] Conferir novo fechamento e gravação com conta ADM real — sem sessão Firebase disponível; antecipação e recorrência permanecem informativas, sem liquidação automática

- [x] Exigir distribuidora na solicitação de cotação e criar card Fintech Premium compartilhado, com atalho exclusivo da Mesa
- [x] Validar requisitos, histórico legado e estados do card (125 testes; conferência visual isolada claro/escuro e celular); encaminhar regra Firebase atualizada
- [ ] Publicar a regra de distribuidora obrigatória no Firebase — ação do usuário no Console
- [ ] Validar solicitação, abertura do atalho e publicação com contas reais ADM/parceiro — sem sessão Firebase disponível

- [x] Automatizar PDF ao publicar simulações, tornar anexo opcional e destacar acesso no ADM
- [x] Testar publicação automática, anexos próprios, cálculos, download e preservação das propostas (36 testes; formulário isolado e download no navegador)

- [x] Home: formulário vira ficha cadastral, sem tela de resultado de simulação
- [x] Remover simulação do Workspace (Passo 1), Passo 6 e link de acompanhamento
- [x] Diagnóstico sem disparo RedeBE (mantém débito e upload do laudo pela Mesa)
- [x] Contratos: remover Assessoria mensal e Avulso genérico; manter Preços e Serviços + Aditivo; anexo do contrato da terceirizada
- [x] Publicar storage.rules no Console do Firebase (ação do usuário)
- [x] Simulações GD múltiplas e AlugSol pela Mesa, com PDFs e regras manuais no chat
- [x] Solicitação e seleção pelo assessor com validação de ficha/documentos e cards Fintech Premium
- [x] Remover proposta Sunne incorporada somente do portal do assessor
- [x] Testes unitários e validação visual claro/escuro, computador/celular
- [x] Publicar firestore.rules e storage.rules atualizadas — usuário confirmou publicação
- [ ] Verificar envio de PDF e seleção com contas reais ADM/assessor — sem sessão autenticada disponível
- [x] Reformular /energiasolar com as dez seções institucionais aprovadas e SEO
- [x] Integrar indicação dos assessores, link copiável e QR Code
- [x] Implementar captação segura no Firestore e testar chegada no Kanban

- [x] Organizar Central Operacional do ADM: Etapa, Ficha, Proposta, Editar valores e Excluir; remover WhatsApp do cliente somente no ADM

- [x] Criar catálogo editável de usinas no ADM, preservando integralmente os valores atuais
- [x] Integrar catálogo salvo à recomendação, regras e comissão de novas vendas
- [x] Testar persistência, concorrência, histórico e edição (146 testes; formulário isolado no navegador)
- [ ] Conferir a aba Usinas com a conta ADM real — sem sessão Firebase disponível
