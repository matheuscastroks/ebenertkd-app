# Auditoria de interface e usabilidade

## Escopo e método

O objetivo é reconhecer a próxima tarefa, comparar informações e chegar à ação sem perder contexto. A revisão cobre professor, aluno adulto, aluno menor, responsável e páginas públicas. A análise é heurística, com contas locais de teste. Não houve pesquisa com usuários. Os resultados de uma rota com dados não cobrem automaticamente seus estados sem dados, com erro ou sem permissão.

O [Linear](https://linear.app/docs/display-options) orientou a separação entre conteúdo principal e informações de apoio. O [Carbon](https://carbondesignsystem.com/components/data-table/usage/) serviu de referência para cabeçalhos, filtros e ações de linha. Para telas pequenas, a referência é o [critério de refluxo da WCAG](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html). A página deve caber em 320 px. A grade de horários pode ter rolagem própria e deve manter a identificação da turma.

## Achados e critérios de aceite

| Prioridade e local | Evidência e consequência | Intervenção e verificação |
| --- | --- | --- |
| Alta · Família e Hoje | Em 390 px, Primeiros passos cobria parte de Regularizar acesso e do próximo exame. Um controle fixo disputava espaço com a ação principal. | Levar a ajuda para o cabeçalho. Abrir e fechar com teclado e conferir que o botão de pagamento continua disponível. |
| Alta · Hoje, fichas e pagamentos | Nomes de pessoas cortados dificultavam conferir a cobrança certa. No código, nome e status disputavam uma linha. | Permitir quebra de nome e separar status. Conferir pessoas com nomes longos, valores e ação de cada registro em 320 e 390 px. |
| Alta · Turmas | A grade horizontal podia ocultar a identificação da linha, segundo a inspeção do código. | Fixar a primeira coluna. Rolar até o fim e conferir associação entre turma e aula. |
| Média · Hoje | No desktop, um exame sem data ocupava mais espaço do que o total em atraso. | Exibir o valor em destaque antes da agenda e condensar o estado vazio. Conferir o destino do link de cobranças e manter acesso às bancas. |
| Média · Graduação | Após reduzir a largura, Estudos apareceu cortado e Certificados ficou fora da área visível. | Reposicionar a aba ativa quando a largura mudar. Conferir que a rolagem manual continua disponível. |
| Média · Pagamentos do aluno | No celular, o contorno era a principal diferença entre o filtro selecionado e os demais. | Usar fundo, peso e contraste. Alternar entre Em aberto e Em análise e verificar o resultado. |
| Média · Portais | Na leitura do código, pontuação e dados de rotina tinham peso semelhante. Nas famílias, quantidades diferentes de pendências mudavam a posição dos resumos. | Manter pendências em primeiro plano. Destacar treino e frequência, alinhar dependentes e conferir cartões com quantidades diferentes de ações. |
| Média · Leitura geral | Tipografia geométrica em textos densos e cabeçalhos de tabela pouco diferenciados nas fichas. | Preservar Poppins nos títulos, usar fonte de sistema no corpo dos portais e alinhar números tabulares. Conferir nomes, valores e leitura de linhas em telas largas e estreitas. |

## Restrições de produto

Manter as permissões por perfil, o título acessível sem faixa superior, a navegação inferior, os atalhos de avisos, o acesso à ajuda durante a integração e os estados de erro e carregamento. Nenhuma alteração de cobrança, matrícula, autenticação ou banco de dados faz parte da revisão.

## Segunda leitura das telas

- **Identidade dos registros.** Nas telas de chamada, turma, banca e evento, o título acessível guardava informações importantes que não apareciam junto das ações. A identificação passa a acompanhar o horário ou a situação do registro. Confira a turma antes de marcar presença e o nome do evento antes de copiar o link.
- **Navegação em 320 px.** Os textos de Agenda e Pagamentos se tocavam. A barra inferior distribui a largura conforme os rótulos. No topo com abas, o celular conserva Avisos na navegação inferior e usa o espaço para as seções. Filtros por situação passam a quebrar linha. O custo é uma linha adicional em listas com muitas opções.
- **Certificados.** No celular, a ação de corrigir um certificado entregue competia com a abertura do PDF. Na administração, o estado ganha cor e os certificados usam duas colunas apenas em telas largas. Para o aluno sem emissão, o vazio explica o que falta.
- **Acesso e recuperação.** Em desktop, a marca e o texto ficavam separados por uma área vazia. A arte de família do próprio aplicativo ocupa o espaço disponível. O formulário continua em primeiro plano no celular e a coluna de acesso admite rolagem em janelas baixas.
- **Ajustes e Avisos.** Quando a configuração inicial já terminou, a ação condicional podia deixar uma linha vazia. Em Avisos, a orientação ao lado do título espremia ambos. A organização agora acompanha o conteúdo disponível.

## Verificação e limites

O inventário inclui 79 rotas do App Router. Em Chrome local, 73 renderizaram uma tela e cinco redirecionaram para outra rota. A verificação usou 320, 390 e 1366 px de largura e 880 px de altura. A leitura combinou capturas, análise de componentes e medição de largura. As rotas foram verificadas por etapas. As telas com ajustes posteriores receberam verificações específicas. As capturas usam dados de teste e ficam fora do repositório.

- Não houve estouro horizontal da página nas medições. Na grade de turmas, ao deslocar o conteúdo em 667 px, o nome da turma permaneceu a 16 px da esquerda.
- A ajuda abriu nos quatro perfis em 320 px. A menor separação medida entre os textos da barra inferior foi de 18 px no perfil de aluno adulto.
- O banco local não tinha reajuste salvo. A lista de envio foi verificada com dados simulados no teste de componente. Não foram alterados valores reais para produzir uma captura.
- A confirmação de recuperação foi aberta sem credencial, no estado de link expirado. Em compartilhamento, o caminho testado foi o de pagamentos. Uma amostra de cada rota dinâmica não cobre todas as combinações de dados e permissões.
- A avaliação não equivale a uma certificação de acessibilidade nem a um teste com usuários. A próxima avaliação com usuários deve observar se professor, responsável e aluno identificam respectivamente uma revisão pendente, o dependente correto e o próximo treino sem orientação.
- Achado fora da interface. O teste de cobertura de backup apontou ausência de duas tabelas na lista de exportação, training_missions e training_mission_completions. O fluxo de backup não foi modificado.

### Inventário de validação

| Rota | Evidência | Larguras em px |
| --- | --- | --- |
| `/admin/academia/contratos` | Tela renderizada | 320, 390, 1366 |
| `/admin/academia/exames` | Tela renderizada | 320, 390, 1366 |
| `/admin/academia/financeiro` | Tela renderizada | 320, 390, 1366 |
| `/admin/academia/graduacoes` | Tela renderizada | 320, 390, 1366 |
| `/admin/academia/historico` | Tela renderizada | 320, 390, 1366 |
| `/admin/academia/identidade` | Tela renderizada | 320, 390, 1366 |
| `/admin/academia` | Tela renderizada | 320, 390, 1366 |
| `/admin/academia/primeiros-passos` | Tela renderizada | 320, 390, 1366 |
| `/admin/academia/regras` | Tela renderizada | 320, 390, 1366 |
| `/admin/alunos/acessos` | Redirecionamento para `/admin/matriculas/acessos` | 320, 390, 1366 |
| `/admin/contratos/cancelamentos` | Tela renderizada | 320, 390, 1366 |
| `/admin/contratos/modelo` | Tela renderizada | 320, 390, 1366 |
| `/admin/contratos` | Redirecionamento para `/admin/contratos/renovacoes` | 320, 390, 1366 |
| `/admin/contratos/renovacoes` | Tela renderizada | 320, 390, 1366 |
| `/admin/eventos/[eventId]` | Tela renderizada | 320, 390, 1366 |
| `/admin/eventos/exames/[eventId]` | Tela renderizada | 320, 390, 1366 |
| `/admin/eventos/exames/[eventId]/pedidos-de-faixa` | Tela renderizada | 320, 390, 1366 |
| `/admin/eventos/exames/certificados` | Tela renderizada | 320, 390, 1366 |
| `/admin/eventos/exames/elegibilidade` | Tela renderizada | 320, 390, 1366 |
| `/admin/eventos/exames` | Tela renderizada | 320, 390, 1366 |
| `/admin/eventos/inscricoes` | Tela renderizada | 320, 390, 1366 |
| `/admin/eventos/novo` | Tela renderizada | 320, 390, 1366 |
| `/admin/eventos` | Tela renderizada | 320, 390, 1366 |
| `/admin/financeiro/calculadora` | Tela renderizada | 320, 390, 1366 |
| `/admin/financeiro/configuracoes` | Redirecionamento para `/admin/academia/financeiro` | 320, 390, 1366 |
| `/admin/financeiro/fechamento` | Tela renderizada | 320, 390, 1366 |
| `/admin/financeiro` | Tela renderizada | 320, 390, 1366 |
| `/admin/financeiro/reajuste/[id]` | Inspeção de código e teste do componente | Sem registro local |
| `/admin/financeiro/reajuste` | Tela renderizada | 320, 390, 1366 |
| `/admin/locais` | Tela renderizada | 320, 390, 1366 |
| `/admin/matriculas/[studentId]` | Tela renderizada | 320, 390, 1366 |
| `/admin/matriculas/acessos` | Tela renderizada | 320, 390, 1366 |
| `/admin/matriculas` | Tela renderizada | 320, 390, 1366 |
| `/admin/matriculas/regularidade` | Tela renderizada | 320, 390, 1366 |
| `/admin/matriculas/retencao` | Tela renderizada | 320, 390, 1366 |
| `/admin` | Tela renderizada | 320, 390, 1366 |
| `/admin/relatorios/anual` | Tela renderizada | 320, 390, 1366 |
| `/admin/sistema` | Tela renderizada | 320, 390, 1366 |
| `/admin/turmas/[classId]/aulas/[lessonId]` | Tela renderizada | 320, 390, 1366 |
| `/admin/turmas/[classId]` | Tela renderizada | 320, 390, 1366 |
| `/admin/turmas/itens` | Tela renderizada | 320, 390, 1366 |
| `/admin/turmas` | Tela renderizada | 320, 390, 1366 |
| `/aluno/calendario` | Tela renderizada | 320, 390, 1366 |
| `/aluno/carteirinha` | Tela renderizada | 320, 390, 1366 |
| `/aluno/conquistas` | Tela renderizada | 320, 390, 1366 |
| `/aluno/contratos/[contractId]` | Tela renderizada | 320, 390, 1366 |
| `/aluno/contratos` | Tela renderizada | 320, 390, 1366 |
| `/aluno/estudos` | Tela renderizada | 320, 390, 1366 |
| `/aluno/eventos/[eventId]` | Tela renderizada | 320, 390, 1366 |
| `/aluno/eventos` | Tela renderizada | 320, 390, 1366 |
| `/aluno/evolucao` | Tela renderizada | 320, 390, 1366 |
| `/aluno/exames` | Tela renderizada | 320, 390, 1366 |
| `/aluno/financeiro` | Tela renderizada | 320, 390, 1366 |
| `/aluno/frequencia` | Redirecionamento para `/aluno/calendario` | 320, 390, 1366 |
| `/aluno/matricula` | Tela renderizada | 320, 390, 1366 |
| `/aluno` | Tela renderizada | 320, 390, 1366 |
| `/aluno/parq` | Tela renderizada | 320, 390, 1366 |
| `/avisos` | Tela renderizada | 320, 390, 1366 |
| `/certificados` | Tela renderizada | 320, 390, 1366 |
| `/compartilhar/[...segments]` | Redirecionamento para `/aluno/financeiro` | 320, 390, 1366 |
| `/configuracoes` | Tela renderizada | 320, 390, 1366 |
| `/eventos/[eventId]/album` | Tela renderizada | 320, 390, 1366 |
| `/` | Tela renderizada | 320, 390, 1366 |
| `/privacidade` | Tela renderizada | 320, 390, 1366 |
| `/recuperar/confirmar` | Link expirado | 320, 390, 1366 |
| `/recuperar` | Tela renderizada | 320, 390, 1366 |
| `/responsavel/dependentes/[profileId]/certificados` | Tela renderizada | 320, 390, 1366 |
| `/responsavel/dependentes/[profileId]/contratos/[contractId]` | Tela renderizada | 320, 390, 1366 |
| `/responsavel/dependentes/[profileId]/contratos` | Tela renderizada | 320, 390, 1366 |
| `/responsavel/dependentes/[profileId]/eventos/[eventId]` | Tela renderizada | 320, 390, 1366 |
| `/responsavel/dependentes/[profileId]/eventos` | Tela renderizada | 320, 390, 1366 |
| `/responsavel/dependentes/[profileId]/exames` | Tela renderizada | 320, 390, 1366 |
| `/responsavel/dependentes/[profileId]/financeiro` | Tela renderizada | 320, 390, 1366 |
| `/responsavel/dependentes/[profileId]/frequencia` | Tela renderizada | 320, 390, 1366 |
| `/responsavel/dependentes/[profileId]/matricula` | Tela renderizada | 320, 390, 1366 |
| `/responsavel/dependentes/[profileId]` | Tela renderizada | 320, 390, 1366 |
| `/responsavel/dependentes/[profileId]/parq` | Tela renderizada | 320, 390, 1366 |
| `/responsavel/dependentes` | Tela renderizada | 320, 390, 1366 |
| `/responsavel` | Tela renderizada | 320, 390, 1366 |
