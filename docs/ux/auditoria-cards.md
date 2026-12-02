# Auditoria dos cards do Ebener TKD

Referência: [UI Cards, de Sajid](https://iamsajid.com/ui-cards/). A regra 6 do guia trata da hierarquia do conteúdo. No exemplo de galeria, o autor também demonstra como separar melhor as fileiras usando 32 px entre linhas e 16 px entre colunas. A proporção serve como referência para galerias, conforme a densidade da tela.

## Checklist

| Critério | Evidência no app | Ajuste e verificação |
| --- | --- | --- |
| **1. O layout funciona sem a caixa** | Em Conquistas, os títulos e os números já identificam Pontos de Espírito, os indicadores de constância e os gráficos. Todos ainda recebem uma superfície parecida. | Testar as seções de leitura com fundo aberto e manter divisórias somente entre dados relacionados. Conferir se o total, os detalhes e os gráficos continuam distinguíveis sem bordas. |
| **2. A ação principal recebe o maior destaque** | A Home do aluno dá a mesma superfície a Pendências, Próximo treino e Conquistas. Em Pagamentos, o código prioriza corretamente a cobrança vencida ou a próxima a vencer com uma única ação primária. | Na Home, concentrar o destaque na pendência que exige ação. Manter o horário do próximo treino legível e conferir também o estado sem pendência. |
| **3. Raio e preenchimento combinam** | O `Card` compartilhado usa raio de aproximadamente 16 px e preenchimento padrão de 20 px, ou 16 px no tamanho compacto. Matrícula do aluno e do dependente repete caixas para Foto do aluno e Atestado médico dentro do resumo. | Manter o padrão de raio. Testar os documentos em linhas dentro da seção, com nome, situação e ação. Aplicar a mesma leitura ao quadro de valor dentro do diálogo de Pagamentos. |
| **4. A consequência aparece junto à ação** | O convite de exame informa prazo e taxa antes dos botões. `Confirmar participação` vem antes de `Recusar convite`. O rodapé do card volta a exibir o valor. | Manter o prazo perto do convite e colocar a consequência financeira junto ao botão principal. Conferir taxa zero, convite com taxa e visualização de menor conforme as permissões existentes. |
| **5. Cada campo ajuda a decidir** | Nos próximos eventos, os dados principais estão visíveis, mas a descrição entra inteira e contagem de inscritos e vagas podem aparecer no mesmo card. A lista também pode incluir organização e prazos por modalidade. | Preservar nome, data, local, valor quando permitido e inscrição. Revisar campos secundários com descrições curtas e longas. Manter informação decisiva como prazo ou lista de espera visível. |
| **6. A hierarquia vem dos dados e do espaçamento** | Em Eventos, os cards vizinhos têm a mesma altura, mas o rodapé à esquerda quebra para duas linhas quando há uma ação de convidado. Em Medalhas, o progresso já fica na base de cada card. A grade de Eventos usa 16 px tanto na horizontal quanto na vertical. | Nas galerias, testar mais espaço entre linhas e colocar preço, disponibilidade e ações nas mesmas linhas visuais. Verificar quando um card tem ação extra, título longo, valor ausente ou inscrições fechadas. Usar `subgrid` se justificar o alinhamento de várias linhas. |
| **7. Cards para reconhecer. Linhas para comparar.** | Os próximos eventos têm ilustrações que distinguem as categorias. Minhas inscrições e Histórico também usam grade, embora sejam consultados por data, situação, valor ou ação. Pagamentos já usa tabela no desktop e linhas no celular. | Manter a grade ilustrada para descoberta. Testar inscrições e histórico em linhas divididas, com data, situação e valor na mesma ordem. Conferir se álbum, cancelamento e detalhes continuam acessíveis. |

## Prioridades

1. **Matrícula.** Achatar Foto do aluno e Atestado médico em uma lista de documentos na matrícula ativa. O mesmo componente aparece para aluno adulto e responsável. Conferir também documento rejeitado, pendente e sem arquivo, com recuperação acessível por teclado e toque.
2. **Eventos.** Padronizar os rodapés e testar grade para descoberta e linhas para acompanhamento. No navegador, o Aulão de chutes e a Confraternização exibiram os preços em alturas diferentes. O Aulão tinha o botão adicional de convidado.
3. **Início e Conquistas do aluno.** Reduzir a competição entre superfícies. Na prévia com aluno de turma ativa, o total de pontos, os indicadores de constância e os dois gráficos têm tratamentos visuais próximos, embora cumpram papéis diferentes. No celular de aluno menor, o detalhamento de pontos ocupa um bloco inteiro acima da sequência e das presenças.
4. **Convites de exame e pagamento.** Colocar a taxa ao lado da confirmação e conferir a necessidade da caixa interna no diálogo de pagamento. Os dois achados vêm da leitura dos componentes que exibem esses estados.
5. **Componentes compartilhados.** Preservar o raio do `Card` e revisar como a sombra afeta formulários, métricas e estados vazios. No Relatório anual, a área mais elevada no topo contém filtros, mas os valores abaixo já têm hierarquia tipográfica suficiente. O elemento aninhado sinalizado ali é o seletor de ano, um controle de formulário.

## Evidência e limites

- Varredura no ambiente local a 1280 e 390 px com os perfis professor, aluno adulto e responsável e com telas públicas. Aluno menor conferido separadamente em 390 px, com as 12 páginas consultadas respondendo no destino solicitado.
- Inspeção visual de Eventos e Conquistas no desktop e de Matrícula do dependente, Relatório anual e Conquistas do menor no celular. O pente-fino de superfícies é uma triagem de marcação. Os exemplos priorizados foram checados também no código ou na interface.
- O ambiente local serviu de amostra para estados e dados. A validação de tarefas, abas internas e combinações de conteúdo fica nos critérios de cada ajuste.
