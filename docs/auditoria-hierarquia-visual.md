# Auditoria de hierarquia visual

Inventário estático das 79 páginas do App Router e das superfícies encontradas em telas, componentes e estados de carregamento. A confirmação visual depende de navegação autenticada e dados de desenvolvimento. Componentes de formulário aparecem no inventário quando usam grades ou superfícies.

## Critérios por tarefa

- **Painéis.** Priorizar a ação ou o indicador do período. Agrupar métricas secundárias e manter resumos próximos do contexto.
- **Comparação e histórico.** Usar linhas comparáveis para datas, estado e ações. Preservar filtros, ordenação e as leituras compactas no celular.
- **Exploração.** Usar destaque por relevância, enquadrar mídia e deixar títulos e datas legíveis. Preservar cards quando cada item tem identidade visual própria.
- **Detalhes.** Dar destaque ao ponto de decisão. Usar colunas que respondem à largura disponível, com informações secundárias em linhas ou grupos.
- **Formulários, políticas e navegação.** Manter campos, validações, ações e ordem dos passos. Usar separadores entre grupos informativos e preservar a superfície de edição.

## Plano por arquivo ou superfície compartilhada

| Arquivo ou área | Diagnóstico | Mudança e aceite |
| --- | --- | --- |
| `review-panel.tsx` | Dados, treino, saúde e contrato disputavam espaço com a decisão da matrícula | Mosaico pela largura do painel, decisão visível logo após a identificação quando pendente, documentos sem caixas aninhadas |
| `class-manager.tsx` | Grade de turmas repetia horários e ações em cartões | Uma tabela com dias, horários, local, capacidade, situação e ações. Rolagem limitada à tabela em telas estreitas |
| `app-sidebar.tsx` e `active-sidebar.tsx` | Seções com várias telas dependiam das abas no conteúdo | Submenus fechados no início, uma seção aberta por vez e rota atual identificada |
| `configuracoes/page.tsx` e tema compartilhado | Aparência dependia do sistema | Permitir Sistema, Claro e Escuro. Persistir neste navegador e aplicar a escolha a superfícies, controles e gráficos |
| `app/admin/eventos/page.tsx`, `event-card.tsx` e `student-events-view.tsx` | Eventos de gestão competem no mesmo tamanho. O detalhe precisa manter a participação ao alcance | Destaque editorial para o próximo evento, histórico em linhas e ação lateral acompanhando a rolagem |
| `app/admin/locais/page.tsx`, `app/admin/eventos/exames/page.tsx` e `portal-contract-list.tsx` | Listas operacionais precisam ser escaneadas por estado, data ou endereço | Agrupar registros em linhas, com ações por registro e os mesmos destinos |
| `app/admin/page.tsx`, `student-dashboard.tsx` e `guardian-overview.tsx` | A primeira ação e o resumo da rotina concorrem com os blocos secundários | Valorizar próximo treino e pendências pela composição e reduzir caixas informativas |
| `metric-card.tsx`, `relatorios/anual/page.tsx` e `closing-content.tsx` | Métricas secundárias têm o mesmo destaque da medida principal | Fazer valor e período liderarem a leitura. Organizar números em faixas contínuas com traços discretos |
| `card.tsx` e `event-gallery.module.css` | Geometria recorrente em formulários, listas, conquistas e exames | Corrigir raio e espaçamento compartilhados e preservar enquadramento, proporções e alvos de interação |
| `enrollment-table.tsx`, `billing-table.tsx`, `registration-table.tsx` e listas operacionais equivalentes | A comparação já é tabular | Preservar a semântica e as ações. Conferir que a alternativa estreita mantém os mesmos dados |
| Políticas, checkout de inscrição, matrícula e formulários de edição | Grades de campos organizam uma sequência de trabalho | Preservar contratos, formulários e mensagens necessárias. Revisar caixas internas, quebras e espaçamento pelo componente compartilhado |
| Planos e preços | A busca local encontrou cálculos, mensalidades, tabelas de faixas de preço e taxas de eventos. As telas de comparação identificadas são operacionais | Manter linhas para valores já tabelados. Aplicar subgrid somente onde há cartões pares com seções que precisam alinhar |

## Rotas

| Rota | Padrão a revisar | Superfície |
| --- | --- | --- |
| `/admin/academia/contratos` | Formulários, políticas e navegação | Composição local ou compartilhada; `contract-policy-form.tsx` |
| `/admin/academia/exames` | Comparação e histórico | Composição local ou compartilhada; `exam-policy-form.tsx` |
| `/admin/academia/financeiro` | Comparação e histórico | Composição local ou compartilhada; `access-policy-form.tsx`, `billing-policy-form.tsx`, `pix-settings-form.tsx` |
| `/admin/academia/graduacoes` | Formulários, políticas e navegação | Composição local ou compartilhada; `belt-ranks-editor.tsx`, `belts-terms-form.tsx` |
| `/admin/academia/historico` | Formulários, políticas e navegação | Composição local ou compartilhada; `history-timeline.tsx` |
| `/admin/academia/identidade` | Formulários, políticas e navegação | Composição local ou compartilhada; `identity-form.tsx` |
| `/admin/academia` | Formulários, políticas e navegação | Composição local ou compartilhada |
| `/admin/academia/primeiros-passos` | Formulários, políticas e navegação | Composição local ou compartilhada; `setup-wizard.tsx` |
| `/admin/academia/regras` | Formulários, políticas e navegação | Composição local ou compartilhada; `compliance-policy-form.tsx`, `gamification-policy-form.tsx`, `notifications-policy-form.tsx`, `retention-policy-form.tsx`, `training-missions.tsx` |
| `/admin/alunos/acessos` | Comparação e histórico | Composição local ou compartilhada; `student-access-table.tsx` |
| `/admin/contratos/cancelamentos` | Comparação e histórico | Composição local ou compartilhada; `cancellations-list.tsx` |
| `/admin/contratos/modelo` | Formulários, políticas e navegação | Composição local ou compartilhada; `contract-template-body.tsx` |
| `/admin/contratos` | Formulários, políticas e navegação | Verificar destino compartilhado |
| `/admin/contratos/renovacoes` | Comparação e histórico | Composição local ou compartilhada; `renewals-content.tsx` |
| `/admin/eventos/exames/certificados` | Comparação e histórico | Composição local ou compartilhada |
| `/admin/eventos/exames/elegibilidade` | Comparação e histórico | Composição local ou compartilhada; `empty-state.tsx`, `filter-chips.tsx`, `eligibility-filters.tsx`, `student-avatar.tsx` |
| `/admin/eventos/exames` | Comparação e histórico | Composição local ou compartilhada; `avatar-group.tsx`, `empty-state.tsx` |
| `/admin/eventos/exames/[eventId]` | Detalhes | Composição local ou compartilhada; `exam-board.tsx` |
| `/admin/eventos/exames/[eventId]/pedidos-de-faixa` | Comparação e histórico | Composição local ou compartilhada |
| `/admin/eventos/inscricoes` | Comparação e histórico | Composição local ou compartilhada; `hub-content.tsx` |
| `/admin/eventos/novo` | Formulários, políticas e navegação | Composição local ou compartilhada; `event-wizard.tsx` |
| `/admin/eventos` | Exploração | Composição local ou compartilhada; `empty-state.tsx`, `filter-chips.tsx`, `event-card.tsx` |
| `/admin/eventos/[eventId]` | Detalhes | Composição local ou compartilhada; `social-event-viability.tsx`, `avatar-group.tsx`, `championship-detail.tsx`, `checkin-list.tsx`, `registration-table.tsx` |
| `/admin/financeiro/calculadora` | Formulários, políticas e navegação | Composição local ou compartilhada; `planning-calculator.tsx` |
| `/admin/financeiro/configuracoes` | Formulários, políticas e navegação | Verificar destino compartilhado |
| `/admin/financeiro/fechamento` | Painéis | Composição local ou compartilhada; `closing-content.tsx` |
| `/admin/financeiro` | Comparação e histórico | Composição local ou compartilhada; `billing-filters.tsx` |
| `/admin/financeiro/reajuste` | Comparação e histórico | Composição local ou compartilhada; `adjustment-wizard.tsx` |
| `/admin/financeiro/reajuste/[id]` | Comparação e histórico | Composição local ou compartilhada; `adjustment-send-list.tsx` |
| `/admin/locais` | Comparação e histórico | Composição local ou compartilhada; `empty-state.tsx`, `location-coordinates-fields.tsx` |
| `/admin/matriculas/acessos` | Comparação e histórico | Composição local ou compartilhada; `page.tsx` |
| `/admin/matriculas` | Comparação e histórico | Composição local ou compartilhada; `empty-state.tsx`, `enrollment-filters.tsx`, `enrollment-table.tsx` |
| `/admin/matriculas/regularidade` | Comparação e histórico | Composição local ou compartilhada; `compliance-filters.tsx`, `compliance-content.tsx` |
| `/admin/matriculas/retencao` | Comparação e histórico | Composição local ou compartilhada; `empty-state.tsx`, `filter-chips.tsx`, `retention-chart.tsx`, `retention-filters.tsx`, `student-avatar.tsx` |
| `/admin/matriculas/[studentId]` | Detalhes | Composição local ou compartilhada; `review-panel.tsx`, `training-missions.tsx` |
| `/admin` | Painéis | Composição local ou compartilhada; `dashboard-sections.tsx` |
| `/admin/relatorios/anual` | Painéis | Composição local ou compartilhada; `events-summary-card.tsx`, `annual-charts.tsx`, `annual-year-picker.tsx` |
| `/admin/sistema` | Painéis | Composição local ou compartilhada; `system-summary.tsx` |
| `/admin/turmas/itens` | Comparação e histórico | Composição local ou compartilhada |
| `/admin/turmas` | Comparação e histórico | Composição local ou compartilhada; `class-manager.tsx` |
| `/admin/turmas/[classId]/aulas/[lessonId]` | Detalhes | Composição local ou compartilhada; `attendance-sheet.tsx` |
| `/admin/turmas/[classId]` | Detalhes | Composição local ou compartilhada; `class-attendance-summary.tsx` |
| `/aluno/calendario` | Detalhes | Composição local ou compartilhada; `monthly-agenda.tsx` |
| `/aluno/carteirinha` | Detalhes | Composição local ou compartilhada; `empty-state.tsx`, `student-avatar.tsx` |
| `/aluno/conquistas` | Exploração | Composição local ou compartilhada; `empty-state.tsx`, `earned-badges.tsx`, `training-missions.tsx` |
| `/aluno/contratos` | Formulários, políticas e navegação | Composição local ou compartilhada; `portal-contract-list.tsx` |
| `/aluno/contratos/[contractId]` | Detalhes | Composição local ou compartilhada; `contract-workspace.tsx` |
| `/aluno/estudos` | Exploração | Composição local ou compartilhada; `study-guide-view.tsx` |
| `/aluno/eventos` | Exploração | Composição local ou compartilhada; `student-events-view.tsx` |
| `/aluno/eventos/[eventId]` | Detalhes | Revisar composição indireta e estados |
| `/aluno/evolucao` | Exploração | Composição local ou compartilhada; `empty-state.tsx` |
| `/aluno/exames` | Comparação e histórico | Composição local ou compartilhada; `student-exams-view.tsx` |
| `/aluno/financeiro` | Comparação e histórico | Composição local ou compartilhada; `payer-billing.tsx` |
| `/aluno/frequencia` | Comparação e histórico | Verificar destino compartilhado |
| `/aluno/matricula` | Formulários, políticas e navegação | Composição local ou compartilhada; `enrollment-workspace.tsx` |
| `/aluno` | Painéis | Composição local ou compartilhada; `student-dashboard.tsx` |
| `/aluno/parq` | Formulários, políticas e navegação | Composição local ou compartilhada; `empty-state.tsx`, `parq-form.tsx` |
| `/avisos` | Comparação e histórico | Composição local ou compartilhada; `announcement-form.tsx`, `notification-center.tsx`, `push-permission-card.tsx` |
| `/certificados` | Comparação e histórico | Composição local ou compartilhada; `certificate-list.tsx` |
| `/compartilhar/[...segments]` | Detalhes | Composição local ou compartilhada |
| `/configuracoes` | Formulários, políticas e navegação | Composição local ou compartilhada; `notification-preferences.tsx`, `push-permission-card.tsx`, `delete-account-section.tsx`, `profile-editor.tsx`, `install-app-card.tsx` |
| `/eventos/[eventId]/album` | Exploração | Composição local ou compartilhada; `empty-state.tsx`, `publish-event-media-form.tsx` |
| `/` | Formulários, políticas e navegação | Composição local ou compartilhada; `auth-entry.tsx`, `auth-shell.tsx` |
| `/privacidade` | Formulários, políticas e navegação | Composição local ou compartilhada |
| `/recuperar/confirmar` | Formulários, políticas e navegação | Composição local ou compartilhada; `auth-shell.tsx` |
| `/recuperar` | Formulários, políticas e navegação | Composição local ou compartilhada; `auth-shell.tsx` |
| `/responsavel/dependentes` | Exploração | Composição local ou compartilhada; `empty-state.tsx`, `student-avatar.tsx` |
| `/responsavel/dependentes/[profileId]/certificados` | Comparação e histórico | Composição local ou compartilhada; `certificate-list.tsx` |
| `/responsavel/dependentes/[profileId]/contratos` | Formulários, políticas e navegação | Composição local ou compartilhada; `portal-contract-list.tsx` |
| `/responsavel/dependentes/[profileId]/contratos/[contractId]` | Detalhes | Composição local ou compartilhada; `contract-workspace.tsx` |
| `/responsavel/dependentes/[profileId]/eventos` | Exploração | Composição local ou compartilhada; `student-events-view.tsx` |
| `/responsavel/dependentes/[profileId]/eventos/[eventId]` | Detalhes | Revisar composição indireta e estados |
| `/responsavel/dependentes/[profileId]/exames` | Comparação e histórico | Composição local ou compartilhada; `student-exams-view.tsx` |
| `/responsavel/dependentes/[profileId]/financeiro` | Comparação e histórico | Composição local ou compartilhada; `payer-billing.tsx` |
| `/responsavel/dependentes/[profileId]/frequencia` | Comparação e histórico | Composição local ou compartilhada; `attendance-history.tsx` |
| `/responsavel/dependentes/[profileId]/matricula` | Formulários, políticas e navegação | Composição local ou compartilhada; `enrollment-workspace.tsx` |
| `/responsavel/dependentes/[profileId]` | Painéis | Composição local ou compartilhada; `dependent-header.tsx`, `graduation-card.tsx` |
| `/responsavel/dependentes/[profileId]/parq` | Formulários, políticas e navegação | Composição local ou compartilhada; `empty-state.tsx`, `parq-form.tsx` |
| `/responsavel` | Painéis | Composição local ou compartilhada; `guardian-overview.tsx` |

## Componentes identificados por área

- **src/app/admin/academia** `financeiro/page.tsx`, `graduacoes/page.tsx`, `page.tsx`
- **src/app/admin/alunos** `acessos/page.tsx`
- **src/app/admin/contratos** `modelo/contract-template-body.tsx`, `modelo/page.tsx`, `renovacoes/renewals-content.tsx`
- **src/app/admin/dashboard-sections.tsx** `dashboard-sections.tsx`
- **src/app/admin/eventos** `exames/certificados/page.tsx`, `exames/elegibilidade/page.tsx`, `exames/page.tsx`, `exames/[eventId]/exam-board.tsx`, `exames/[eventId]/pedidos-de-faixa/page.tsx`, `inscricoes/hub-content.tsx`, `page.tsx`, `[eventId]/page.tsx`
- **src/app/admin/financeiro** `fechamento/closing-content.tsx`, `fechamento/page.tsx`, `reajuste/page.tsx`
- **src/app/admin/locais** `page.tsx`
- **src/app/admin/matriculas** `regularidade/compliance-content.tsx`, `retencao/page.tsx`
- **src/app/admin/page.tsx** `page.tsx`
- **src/app/admin/relatorios** `anual/page.tsx`
- **src/app/admin/sistema** `page.tsx`, `system-summary.tsx`
- **src/app/admin/turmas** `itens/page.tsx`, `[classId]/page.tsx`
- **src/app/aluno** `calendario/page.tsx`, `carteirinha/page.tsx`, `conquistas/page.tsx`, `evolucao/page.tsx`, `page.tsx`
- **src/app/compartilhar** `[...segments]/page.tsx`
- **src/app/configuracoes** `delete-account-section.tsx`, `page.tsx`, `profile-editor.tsx`
- **src/app/eventos** `[eventId]/album/page.tsx`
- **src/app/privacidade** `page.tsx`
- **src/app/responsavel** `dependentes/page.tsx`, `dependentes/[profileId]/frequencia/page.tsx`, `dependentes/[profileId]/page.tsx`
- **src/components/auth** `auth-entry.tsx`, `auth-shell.tsx`, `register-card.tsx`
- **src/components/dashboard** `account-menu.tsx`
- **src/components/pwa** `install-app-card.tsx`
- **src/components/shared** `avatar-group.tsx`, `empty-state.tsx`, `feedback-alert.tsx`, `filter-chips.tsx`, `metric-card.tsx`
- **src/components/skeletons** `inline-cards-skeleton.tsx`, `inline-rows-skeleton.tsx`, `inline-table-skeleton.tsx`, `metric-strip-skeleton.tsx`
- **src/features/academy** `components/access-policy-form.tsx`, `components/belt-ranks-editor.tsx`, `components/belts-terms-form.tsx`, `components/billing-policy-form.tsx`, `components/compliance-policy-form.tsx`, `components/contract-policy-form.tsx`, `components/exam-policy-form.tsx`, `components/gamification-policy-form.tsx`, `components/history-diff.tsx`, `components/history-timeline.tsx`, `components/identity-form.tsx`, `components/notifications-policy-form.tsx`, `components/pix-settings-form.tsx`, `components/retention-policy-form.tsx`, `components/setup-wizard.tsx`
- **src/features/billing** `components/adjustment-send-list.tsx`, `components/adjustment-wizard.tsx`, `components/billing-filters.tsx`, `components/billing-table.tsx`, `components/charge-actions.tsx`, `components/closing-competence-picker.tsx`, `components/payer-billing-view.tsx`, `components/payer-billing.tsx`, `components/planning-calculator.tsx`, `components/student-access-gate.tsx`
- **src/features/classes** `components/attendance-history.tsx`, `components/attendance-sheet.tsx`, `components/check-in-card.tsx`, `components/class-attendance-summary.tsx`, `components/class-manager.tsx`, `components/monthly-agenda.tsx`, `components/monthly-frequency.tsx`, `components/retention-chart.tsx`, `components/retention-filters.tsx`
- **src/features/contracts** `components/cancellations-list.tsx`, `components/contract-workspace.tsx`
- **src/features/events** `components/championship-detail.tsx`, `components/championship-panels.tsx`, `components/checkin-list.tsx`, `components/event-card.tsx`, `components/event-wizard.tsx`, `components/events-summary-card.tsx`, `components/hub-queue.tsx`, `components/publish-event-media-form.tsx`, `components/registration-table.tsx`, `components/social-event-viability.tsx`, `components/student-events-view.tsx`
- **src/features/exams** `components/admin-study-guidance.tsx`, `components/certificate-list.tsx`, `components/eligibility-filters.tsx`, `components/exam-belt-order.tsx`, `components/student-exams-view.tsx`
- **src/features/families** `components/dependent-header.tsx`, `components/guardian-overview.tsx`, `components/portal-contract-list.tsx`
- **src/features/locations** `components/location-coordinates-fields.tsx`
- **src/features/notifications** `components/announcement-form.tsx`, `components/notification-center.tsx`, `components/notification-inbox.tsx`, `components/notification-preferences.tsx`, `components/push-permission-card.tsx`
- **src/features/operations** `components/annual-charts.tsx`, `components/annual-year-picker.tsx`
- **src/features/students** `components/compliance-filters.tsx`, `components/earned-badges.tsx`, `components/edit-student-dialog.tsx`, `components/enrollment-filters.tsx`, `components/enrollment-form.tsx`, `components/enrollment-status-view.tsx`, `components/enrollment-stepper.tsx`, `components/enrollment-steps.tsx`, `components/enrollment-table.tsx`, `components/enrollment-workspace.tsx`, `components/graduation-card.tsx`, `components/parq-form.tsx`, `components/review-panel.tsx`, `components/student-access-table.tsx`, `components/student-avatar.tsx`, `components/student-dashboard.tsx`, `components/study-guide-view.tsx`, `components/training-missions.tsx`

## Verificação

Percorrer admin, aluno e responsável com dados de desenvolvimento, checar mobile, tablet e desktop e medir estouro horizontal. Conferir teclado no menu, interações no detalhe e preferência visual ao recarregar. Comparar a semântica dos campos e vínculos com o estado anterior antes de publicar.

A varredura local de layout cobriu 59 combinações de perfil e página (54 endereços distintos) em 390, 768 e 1440 px, sem estouro horizontal na página. As variações da Grade de Turmas mantêm a rolagem dentro da tabela. Os fluxos autenticados de tema, navegação da barra lateral e ficha de matrícula foram verificados no navegador. A cobertura das rotas que exigem identificadores específicos depende dos dados de teste disponíveis.

A verificação complementar percorreu 21 detalhes vinculados a registros acessíveis pelos menus e listagens, também sem estouro horizontal na página nos três tamanhos.

As quatro páginas públicas também passaram pela verificação responsiva. Os caminhos de detalhe de campanha de reajuste e de compartilhamento assinado ficaram no inventário estático porque não havia registros de teste correspondentes. O mosaico de eventos foi conferido novamente após ajustar o encaixe das ilustrações.
