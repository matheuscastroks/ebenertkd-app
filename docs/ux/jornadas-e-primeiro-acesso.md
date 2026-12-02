# Jornadas e primeiro acesso

A revisão foi feita no navegador interno com contas locais recém-criadas de professor e aluno adulto. Os percursos foram iniciados pelos menus e ações visíveis. A auditoria inspecionou formulários e estados de leitura sem efetuar pagamentos, aprovar matrículas, cancelar aulas ou publicar eventos.

| Jornada | O que apareceu | Ajuste |
| --- | --- | --- |
| Professor abre o treino da noite pela tela Hoje | “Fazer chamada” levava à turma. Sem aula criada, a ação disponível era “Criar aula de hoje”. | “Abrir treino” descreve o destino. A ação de chamada continua dentro da turma. |
| Professor procura uma ficha | Alunos abriu filtros de status, graduação e turma. “Ver ficha” abriu a identificação, documentos, contrato e a seção de decisão. | Manter o percurso. |
| Professor encontra cobranças ou inscrições | Financeiro ofereceu “Revisar comprovante” na lista. Eventos mostrou “Novo evento”, “Inscrições” e “Exames de faixa”. | Manter os destinos visíveis. |
| Aluno novo se orienta depois de entrar | O painel apresentou “Preencher ficha”, que abriu a primeira das quatro etapas com opção de salvar rascunho. A Agenda explicava a ausência de turma só abaixo do calendário. | Manter a ficha como primeira ação e explicar a ausência de turma no início da Agenda. |
| Aluno novo consulta pagamentos | Sem cobranças, a tela exibiu busca e sugeriu trocar o filtro. | Explicar quando as cobranças aparecem. Os filtros continuam disponíveis para quem tem cobranças. |
| Aluno busca exame e certificado | Eventos apontou para Faixa › Exames. A tela de Exames apresentou dois links de Certificados para o mesmo destino. | Manter o link no menu de Faixa. |
| Aluno tenta sair | O menu fechou, mas a sessão continuou ativa em duas tentativas. | Usar a ação de seleção do menu para enviar o formulário de saída, incluindo acionamento por teclado. |

## Orientação inicial

O primeiro acesso já leva ao painel. Para o aluno, o primeiro passo útil é abrir a ficha e entender o que ainda depende da academia. Para o professor, é abrir o treino ou uma pendência da rotina. A configuração da academia tem seu próprio ponto de entrada em Ajustes. Um questionário ou passeio pelas telas adicionaria etapas antes dessas tarefas. A orientação deve aparecer no estado em que a dúvida surge, como a falta de turma ou de cobrança.

A [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/onboarding) recomenda onboarding rápido e opcional, com aprendizado na própria tarefa e dicas no contexto. O [Material Design](https://m2.material.io/design/communication/onboarding.html) diferencia o acesso direto ao produto das experiências que exigem configuração ou escolhas. A [análise da Nielsen Norman Group](https://www.nngroup.com/articles/mobile-app-onboarding/) explica por que dicas apresentadas no momento de uso podem ser mais eficazes do que instruções que a pessoa precisa lembrar depois.

## Verificação após os ajustes

### Critérios para o próximo primeiro acesso

O painel abre diretamente. O botão flutuante “Primeiros passos” abre a lista e o progresso. Nas telas ligadas ao fluxo, “Ajuda nesta tela” exibe a dica da tarefa. O progresso atual fica no navegador, por perfil. Para o aluno adulto, abrir a ficha ou uma agenda vazia deixa a etapa pendente. Uma ficha já salva pode ser reconhecida quando consultada.

O servidor registra a primeira visita observada ao portal, os dias de visita, a abertura e a conclusão do guia e a primeira ação de valor do perfil principal. Para o professor, conta salvar uma chamada ou consultar uma lista de elegibilidade com dados. Para o responsável, conta consultar a frequência de um dependente com registros. Para o aluno, conta consultar conteúdo de treino ou faixa.

O relatório agregado está em `scripts/appwrite/onboarding-report.ts`. Execute com o ambiente configurado e passe os IDs dos perfis de teste como argumentos para excluí-los. O total de interações usa os acionamentos de controles registrados no navegador que concluiu a ação de valor, com limite de 999. A retenção usa dias com portal visível. Para perfis existentes, a coorte começa na primeira visita observada pela medição.

| Quem entra | Primeira tarefa concreta | Quando os dados ainda não existem |
| --- | --- | --- |
| Professor | Salvar a chamada da turma ou consultar sua lista de elegíveis para exame | Oferecer o cadastro ou a escolha da turma conforme as permissões |
| Aluno adulto | Consultar a próxima aula ou a evolução de faixa | Oferecer a ficha e permitir retomar o rascunho |
| Responsável | Consultar a frequência do dependente escolhido | Abrir a ficha do dependente ou mostrar a situação do vínculo |
| Aluno menor | Ver sua faixa e seu histórico de treinos | Explicar quando o primeiro treino aparecerá |

Usar o perfil autenticado para selecionar os destinos permitidos. Quando houver mais de um destino útil, apresentar uma pergunta opcional, “O que você quer fazer primeiro?”, com ações concretas. A escolha abre a tarefa. O checklist deve ter três a cinco passos aplicáveis ao perfil, mostrar o progresso também no celular e reconhecer tarefas que a pessoa já realizou. Orientar no momento da interação, por exemplo ao escolher a turma antes de registrar presença. Login e vínculo continuam necessários para acessar dados privados. Foto, preferências e permissão de notificações podem esperar.

### Medição proposta

Para o aluno, o aceite define a primeira consulta a uma aula ou à evolução como ativação. Salvar a ficha conta como uma etapa do checklist. Se o aluno aguarda a academia atribuir uma turma, registrar essa espera separadamente.

Para uma ficha ainda incompleta, enviar um único push após 48 horas de inatividade, somente com autorização. Para menores, o destinatário é o responsável vinculado. Revalidar o vínculo, a autorização e o estado da ficha no envio. Qualquer edição adia o disparo, e a conclusão da ficha cancela a pendência. O link deve abrir a ficha correta após a autenticação. Validar os limites de 47h59 e 48h, a retirada de permissão e a repetição da rotina.

- Contar cada perfil uma vez na coorte do primeiro acesso autenticado. Medir cliques e tempo entre esse acesso e a primeira tarefa de valor confirmada. Reportar mediana e percentil 90 por perfil, com o tamanho da amostra e a parcela que ainda não chegou à tarefa.
- Medir conclusão como perfis que terminaram as etapas aplicáveis divididos pelos que iniciaram. Registrar separadamente quem pulou, retomou ou encontrou uma tarefa indisponível.
- Medir ativação como perfis que chegaram à primeira tarefa de valor em até sete dias divididos pelos novos perfis com sete dias observáveis. Registrar salvamentos só após confirmação e consultas só quando o conteúdo relevante estiver disponível.
- Em D1, D7 e D30, contar quem voltou e realizou uma ação no respectivo dia local após o primeiro acesso. Usar como denominador apenas a coorte que já alcançou aquele dia. Excluir contas de teste, deduplicar reenvios e evitar dados da ficha nos eventos.
- Comparar o fluxo atual com o novo em tarefas equivalentes, separando usuários com e sem turma. As metas numéricas dependem da medição inicial. A revisão local não mediu retenção nem tempo de usuários reais.

A escolha curta e a ajuda dentro da tarefa seguem a pesquisa sobre custo de interação da [Nielsen Norman Group](https://www.nngroup.com/articles/mobile-app-onboarding/) e a aplicação da [Lei de Hick](https://lawsofux.com/hicks-law/) à quantidade de alternativas.

### Resultado da revisão anterior

No build local atualizado, o navegador interno mostrou o aviso acima do calendário e a mensagem de primeira cobrança em Pagamentos. O link único em Exames abriu Certificados. “Abrir treino” levou à seção “Aula de hoje”. A saída por clique e por teclado voltou à entrada, e uma nova visita à área do aluno após a saída exigiu login. Passaram 27 testes focados, lint, TypeScript e os builds de produção e local.
