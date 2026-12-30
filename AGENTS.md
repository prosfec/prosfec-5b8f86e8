<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Persist admin movement-read timestamps on each lead, not browser storage, so the queue is shared across staff devices.

- Leads de energia solar ficam na coleção `leads_energia`, separada de `leads_distribuidos`, porque o funil solar tem fluxo comercial próprio (4 etapas, sem consulta/taxa).
- Saques solares e seus leads devem mudar de estado juntos em transações Firestore com validação dos IDs e valores atuais, porque a Mesa e o parceiro podem agir simultaneamente e um mesmo contrato não pode ser pago duas vezes.
- Credit diagnosis requests never call an external API: the server records the request, debits the partner and queues it for staff to attach the PDF, because reports now come from an offline external source.
- The principal Assessoria/Avulso contract is discontinued; only already-signed ones are served, so historical signatures stay immutable while new contracts are only price-and-service documents.
- The admin dashboard loads Firestore collections lazily per tab (once per session) with server-side counts for menu badges; never reintroduce a full-database load on login or open-ended onSnapshot listeners, because they drove Firestore reads far above the free quota.
- Solar simulation PDFs and published offers are owned by the Mesa; store offers on the energy lead and reference their IDs from chat notes so lazy loading remains unchanged.
- Generate native solar proposal PDFs during Mesa publication and persist immutable input snapshots per offer; download fallbacks must use those snapshots, never the current lead, to preserve the published financial terms.
- Requesting and selecting solar offers uses Firestore transactions and matching security-rule validation; clearing the solar operational chat wipes all chat notes (proposals, event cards and texts) per owner decision while leaving lead status and financial fields intact.
- Official proposal selection (`proposta_selecionada`) and Mesa quick pending alerts (`pendencia_mesa`) render as dedicated event cards via `src/lib/chatEventosEnergia.ts`; quick message templates live in `configuracoes/mensagens_rapidas_energia` with admin-only transactional revision checks so staff share templates without changing Firestore rules.
- Institutional energy capture uses the existing Firebase service identity over REST, signed same-origin submissions and create-only request IDs; never open anonymous Firestore writes or replace the existing CRM backend.
- Public energy referral responses project only the assessor's public-facing name and WhatsApp; lead attribution is revalidated server-side and uses the existing solar Kanban field names.
- PROSFEC Energy has a single partner profile, `Parceiro Comercial` (`src/lib/perfilParceiroEnergia.ts`); legacy plan names (Representante Comercial, Assessor/Corretor de Energia) must keep being recognized as the same profile, with no training/evaluation flow, because old partner docs and shared links must never lose access. Its contract acceptance is stored on the partner doc with version, since the commercial-partnership contract is autonomous (no subordination).
- `/parceiro-energy` is the only Energy sign-in/sign-up entry and shows no financial plans or prices; old sign-up paths redirect to it preserving the raw query string, because invite links (`?ref=`) are already in circulation.
- Plant configuration is stored in `configuracoes/catalogo_usinas` with admin-only transactional revision checks and a lossless legacy fallback; recommendation and commission engines consume the same validated catalog because commercial changes must not require code edits or overwrite concurrent updates.
- Commission configuration supports monetary/kWh tier criteria and separate adhesion, first-paid-invoice advance and recurring rates; closing stores its calculation snapshot and credits only adhesion, because conditional amounts must not become immediately withdrawable. Legacy plant commission models are upgraded in memory using a model version and persisted only on an explicit transactional catalog save, preserving revision checks and future admin edits.
- Published offers and closed leads keep their saved snapshots and values; catalog edits only feed new recommendations and explicit Mesa edits because historical financial terms must remain immutable.
- Keep distributor and solar-panel fields outside full-dossier completeness; quotation requests validate their own prerequisites, preserving existing lead stages and requests.
- Render quotation request events through a shared ADM/partner card and recognize only the exact legacy system message; this preserves history without converting ordinary conversation into events.
- Solar commission math (base = kWh × tariff × (1 − discount), per-plant seller %, 5% first-generation network bonus) lives in `src/lib/comissoesEnergia.ts` with tests; the Mesa closing form only pre-fills from it and stays editable, because staff keep the final say.
- The energy network bonus is stored on the closed lead (`patrocinadorId`, `comissaoPatrocinador`, `comissaoPatrocinadorStatus`) so "Minha Rede" queries leads by sponsor; energy representatives linked by `parentPartnerId` are excluded from the Master financial team list to keep the two areas separate.
- Loyalty discounts (12/24 months) are optional per discount band (`f12`/`f24`) and the first band may start above 0 kWh; the 121 table upgrades saved catalogs in memory via `versaoDescontos` and persists only on explicit save, because admin edits must never be overwritten.
- Opportunity Raio-X uses on-demand AI (Lovable AI Gateway, `src/lib/raioXIa.server.ts`) cached in `parceiros/{id}/raiox_ia`, because the static estimate was unreliable and AI should only run when a partner asks.
- CNPJ discovery never calls AI; the opportunity card opens the browser search through `janelaLateralGoogle`, while typed CNPJs keep the official lookup, because the owner chose manual discovery without AI credit usage. Preserve the independent Raio-X AI flow.

- Solar payment calendars are centralized in `src/lib/calendarioComissaoEnergia.ts`; only new closings get a calendar version and frozen due date, while all unversioned historical contracts stay monthly. Partner withdrawal checks, Firestore rules and ADM settlement must agree, because payment timing and concurrent settlement cannot diverge.
- The platform operator's legal identity (name, CNPJ, address, venue, finance-sector CNPJ note) lives only in `src/lib/dadosEmpresa.ts`; contracts, terms and templates interpolate it, because hard-coded copies had drifted into two different companies.

- Customer solar-chat access reuses the existing Firebase REST service in `chatClienteEnergia.server.ts`, with signed expiring sessions and version-precondition writes; never open anonymous database/storage access, and project only customer-safe DTOs because the same lead contains internal notes and financial partnership fields.
