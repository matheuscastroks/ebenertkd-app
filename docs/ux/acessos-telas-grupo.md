# Acessos às melhorias do grupo

Revisão de 30/11/2026. Os destinos gerais ficam nos menus de cada perfil; ações de uma turma, evento ou banca ficam junto do item selecionado.

| Destino ou ação | Professor | Aluno adulto/menor | Responsável |
| --- | --- | --- | --- |
| Certificados | Eventos → Certificados | Faixa → Certificados | Família → abrir dependente → Certificados |
| Álbum de evento | Eventos → Agenda → abrir evento → Álbum | Eventos → inscrição confirmada/histórico → Álbum | Família → dependente → Eventos → inscrição → Álbum |
| Álbum de exame | Eventos → Exames de faixa → abrir banca → Álbum | Faixa → Exames → exame confirmado/histórico → Álbum | Família → dependente → Exames → exame confirmado/histórico → Álbum |
| Pedidos de faixa | Eventos → Exames de faixa → abrir banca → Conferir pedidos de faixa | Faixa → Exames → exame confirmado → Pedido de faixa (menor consulta) | Família → dependente → Exames → Pedido de faixa |
| Orientações da banca | Eventos → Exames de faixa → abrir banca → Orientações da banca | Faixa → Exames → exame confirmado | Família → dependente → Exames → exame confirmado |
| Viabilidade de evento | Eventos → Agenda → abrir evento; metas também aparecem no cadastro/edição | — | — |
| Achados e entregas | Turmas → Achados e entregas | — | — |
| Cancelamento/horário/local da aula | Turmas → Grade → abrir turma → aula | Agenda mostra a ocorrência efetiva | Família → dependente → Frequência |
| Convites e cobrança após aceite | Eventos → Exames de faixa/Aptidão | Faixa → Exames (adulto responde, menor consulta) | Família → dependente → Exames |
| Avisos | Avisos | Avisos | Avisos |

## Ajustes de navegação

- Certificados ganhou segmento próprio em Faixa e em Eventos do professor.
- O menu do dependente ganhou Certificados, com rota própria em `/responsavel/dependentes/[profileId]/certificados`. A identificação e a troca de dependente permanecem disponíveis nessa área. O botão da tela de exames e a seleção do dependente em `/certificados` apontam para essa rota.
- O conteúdo da lista de certificados é compartilhado entre as telas; consulta e PDF continuam sujeitos às mesmas permissões. Os links antigos `/certificados?aluno=...` continuam funcionando.
- O álbum marca Eventos como seção ativa para professor e alunos, e Família para responsáveis.
- As rotas de compartilhamento são pontos de entrada para links recebidos e ações de copiar link, não destinos independentes de menu.
- Os demais acessos da tabela já existiam nas respectivas telas. Álbuns continuam disponíveis apenas para os participantes e famílias autorizados; convites sem aceite não recebem o acesso ao álbum.

## Verificação

Os testes de navegação verificam segmentos, destinos existentes, associação de seção e visibilidade por perfil. Os testes da família verificam a troca de dependente em Certificados; a nova página delega a consulta ao responsável autenticado e recusa acesso a outra família.

Passaram 27 testes focados. No navegador, foram percorridos os menus como professor, aluno adulto, responsável e menor, em desktop e celular. Os percursos incluíram certificados, álbuns de eventos e de exames e, para o professor, pedidos de faixa e achados/entregas. As páginas de destino foram alcançadas por cliques na navegação e nas ações contextuais, sem abrir suas URLs diretamente. Os dados temporários foram removidos ao final.

Lint, TypeScript, build de produção e `git diff --check` também passaram. A validação e as alterações foram realizadas no ambiente local.
