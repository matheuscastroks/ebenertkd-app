# Convites de exame e mudanças de aula

## Escopo ampliado pelo usuário

Em 30/11/2026, o usuário confirmou a implementação de todas as nove melhorias levantadas no histórico do grupo, incluindo os fluxos abaixo. As prioridades 1 a 3 e os links compartilháveis continuam fazendo parte da validação.

### Pedido de faixas

Aluno adulto ou responsável informa modelo e comprimento. O professor confere, pode informar a referência do fornecedor e exporta os pedidos conferidos para compra. Alterações após conferência exigem reabertura pelo professor. O menor consulta o pedido sem editar. Verificar isolamento entre famílias, aprovação, reabertura e consolidação da lista.

### Certificados

Graduações aprovadas, inclusive históricas, alimentam o controle. O professor confere o nome de impressão, emite PDF e registra entrega. Corrigir dados exige nova conferência e emissão. Exportar dados conferidos e permitir leitura do PDF pelo aluno e responsável vinculados. A geração usa a fonte do app, com dados e revisão da emissão. Verificar permissões, transições, acentos, diagramação e emissão em horário de Brasília.

### Viabilidade de eventos sociais

Professor define metas de participação ou arrecadação e data de decisão. O app mostra participantes confirmados e pagamentos recebidos, respeitando estornos. O professor decide sobre a realização do evento. Verificar convidados/acompanhantes, pagamentos em análise, quitação e cancelamentos.

### Preparação por banca

Professor publica orientações oficiais de cada exame, com revisão e data, aproveitando os materiais por faixa existentes. Alunos inscritos e famílias consultam a versão publicada. Verificar acesso por situação da participação e revisão após alteração.

### Álbum privado

O professor publica fotos e vídeos. Participantes e famílias vinculadas visualizam. Os arquivos ficam privados e as rotas de leitura conferem o vínculo. Verificar famílias diferentes, convites sem aceite, tipos/tamanhos de arquivo, duplicação e reprodução do vídeo.

### Achados e entregas

Professor registra tipo, descrição e responsável/destinatário opcional. Entrega guarda autor e data. Correções preservam o histórico de auditoria. Verificar autorização administrativa, repetição, correção e navegação móvel.

## Convites de exame

- Professor informa o prazo e convida o aluno na banca ou na elegibilidade. A confirmação pertence ao aluno adulto ou ao responsável vinculado.
- A banca mostra pendência, recusa, expiração e confirmação. Registros antigos mantêm sua situação. O prazo encerra no fim do dia em Brasília.
- Aceitar gera uma taxa com vencimento na data do exame. Repetir o aceite não cria outra taxa. Pagamento e participação são independentes.
- Verificar permissões, prazo, recusa sem cobrança, aceite repetido e compatibilidade com inscrições existentes.

## Mudanças de aula

- Professor pode cancelar uma ocorrência ou editar seu horário e local. A grade semanal continua valendo para as demais datas.
- Agenda e Próximo treino leem a mesma ocorrência efetiva. Cancelamento sai do cálculo de Próximo treino e permanece visível na agenda.
- Avisar alunos e responsáveis vinculados à turma após salvar. Preservar registros de presença. Verificar mudança de horário sem duplicar a aula original, cancelamento de aula projetada e destinatários.

## Validação e operação

- As novas tabelas, atributos e o armazenamento privado foram declarados em `scripts/appwrite/schema.ts` e provisionados somente no Appwrite local. A implantação em produção ainda precisa aplicar esse esquema e publicar a aplicação e a função de backup atualizada.
- O álbum usa o bucket privado `event-media`. O limite global de armazenamento do Appwrite deve permitir arquivos de 50 MiB; o exemplo Docker e o guia local foram atualizados. Backup e restauração reconhecem o bucket e as novas tabelas.
- Foram exercitados no navegador os perfis professor, aluno adulto, responsável e menor, incluindo telas móveis, convites, links autenticados, agenda, viabilidade, certificados, álbum e registros de achados/entregas. O álbum recusou arquivo com tipo forjado e duplicação e serviu vídeo com resposta parcial HTTP 206.
- O PDF foi gerado, renderizado e inspecionado; emissão, exportação e entrega foram verificadas com dados temporários. Caracteres ausentes na fonte impedem a emissão com uma mensagem de erro, preservando o estado anterior.
- Os testes focados cobrem regras, autorização, transações, conflitos e erros. A primeira tentativa da suíte completa apresentou timeouts no editor de graduações e foi interrompida; os 16 testes desse editor passaram na execução isolada. Isso não equivale a uma execução completa verde.
- A rodada final de regressão de pedidos e certificados passou com 12 testes. Lint, TypeScript, `git diff --check` e o build de produção passaram. A conferência e a reabertura de faixas foram repetidas no navegador sem recarregamento manual, incluindo a exportação dos pedidos conferidos.
- Os dados e arquivos temporários de validação foram removidos dos fluxos concluídos. Nenhuma publicação em produção foi realizada.

## Validação final para commit

Após separar os ajustes visuais paralelos, a versão exata desta entrega foi validada em um checkout isolado: 244 arquivos de teste e 1.282 testes passaram. Lint e build de produção também passaram. Os ajustes visuais de outras tarefas foram preservados no workspace original.
