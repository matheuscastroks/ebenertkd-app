# Revisão geral das telas — dezembro de 2026

## Escopo e aceite

Revisar as páginas do professor, aluno adulto, aluno menor, responsável e as telas públicas, com foco em ações abaixo de cartões, limites de campos e botões, componentes compartilhados e navegação. Preservar as regras de negócio, permissões e dados.

Verificar as páginas renderizadas em 320, 390, 768 e 1280 px; manter separação entre os cartões e suas ações externas; evitar controles cortados, rolagem horizontal acidental e erros de hidratação. Verificar também abas, seleção do calendário, abertura e cancelamento de confirmação e menu móvel.

## Problemas encontrados e correções

| Problema observado | Correção |
| --- | --- |
| Campos financeiros usavam a largura da janela para decidir as colunas, mesmo dentro de um cartão estreito. | Colunas respondem à largura do próprio formulário. |
| Opções de vencimento e campo de beneficiário PIX não cabiam em certas larguras. | Grade automática dos dias, ajuste do espaço interno e remoção da largura mínima do campo PIX. |
| Rótulos longos de salvar e simular ultrapassavam a área disponível em 320 px. | Quebra de texto e largura máxima nos botões afetados. |
| Calendário ultrapassava o cartão em 320 px. | Dias podem encolher com a coluna, preservando a altura de toque. |
| Ações das matrículas podiam ultrapassar o cartão móvel. | Rodapé permite quebra de linha e mantém espaço entre informações e ações. |
| Ícones, faixa e carregamento de valores produziam elementos de bloco dentro de texto. | Elementos inline; `Skeleton` aceita composição com `asChild`. O HTML do servidor mantém os elementos dentro do parágrafo. |
| Decisão de matrícula aparecia depois dos dados no celular. | Decisão primeiro na ordem do documento, mantendo a distribuição em colunas no desktop. |

Os ajustes de distribuição em colunas e cartões já presentes na árvore de trabalho foram preservados e incluídos na revisão.

## Evidência e acompanhamento

A primeira varredura abriu todas as 77 páginas do inventário: 106 combinações de perfil e rota, em quatro larguras, totalizando 424 verificações. Incluiu os destinos dos redirecionamentos existentes. Os problemas acima foram encontrados nessa varredura ou em reproduções focadas.

Regressões permanentes:

- `tests/e2e/layout-regressions.spec.ts`: limites dos formulários e botões, separação das ações, calendário e navegação móvel, usando somente servidor e contas locais.
- `src/components/skeletons/inline-content.test.tsx`: interpretação do HTML do servidor com faixa e carregamento dentro de parágrafo.
- `src/components/ui/inline-icons.test.tsx`: validade dos ícones em conteúdo de texto.

A repetição da varredura, combinada com a nova execução dos perfis de aluno após o ajuste do calendário, cobriu as 106 combinações sem apontar transbordamento, falta de espaço entre cartões e ações externas ou erros de renderização. Os cinco testes de navegador passaram, assim como o lint e o build otimizado com checagem de TypeScript. A validação foi feita no ambiente local com os cenários descritos acima.

A suíte unitária inicial teve 1.278 sucessos e seis falhas concentradas nos testes de campeonato. A data móvel do evento cruzava a virada de ano e mudava a categoria da fixture. Fixar a data e o relógio dos testes resolveu as seis falhas e os 24 testes do arquivo passaram na repetição. Os testes focados da agenda e da lista de matrículas também passaram após seus últimos ajustes.
