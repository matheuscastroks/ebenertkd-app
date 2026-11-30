# Cobertura da navegação do portal

Revisão de 30/11/2026: inventário das 76 páginas, layouts ancestrais e telas de erro. O objetivo é garantir sidebar no desktop e navegação inferior no celular nas telas autenticadas, sem duplicar a moldura.

## Achados e correções

| Tela | Evidência no código | Correção |
| --- | --- | --- |
| Certificados do aluno/família (`/certificados`) | Usava `PortalShell`, que apresenta o conteúdo, sem um layout com `PortalFrame`, responsável pela navegação. | Adicionado `src/app/certificados/layout.tsx`, com autenticação e a moldura do perfil atual. |
| Álbum (`/eventos/[eventId]/album`) | Mesma omissão, fora dos layouts de professor, aluno e responsável. | Adicionado `src/app/eventos/layout.tsx`, com autenticação e a moldura do perfil atual. |

A escolha de aluno em `/compartilhar/[...segments]` já recebeu a correção na revisão anterior. As áreas `/admin`, `/aluno`, `/responsavel`, `/avisos` e `/configuracoes` já fornecem a moldura pelos seus layouts. A revisão preserva as regras de acesso e os dados dessas telas.

Login, recuperação de senha, política de privacidade e a página global de endereço inexistente são telas públicas e continuam com apresentação própria. PDFs, arquivos e endpoints de API não são páginas de navegação.

## Prevenção de regressão

`src/lib/navigation/portal-frame-coverage.test.ts` percorre as páginas e os estados especiais, analisa o JSX e os layouts ancestrais e exige uma única moldura nas telas do portal. As exceções públicas ficam explícitas. A verificação detecta tanto molduras ausentes quanto duplicadas.

Antes da correção, o teste apontou exatamente certificados e álbum. Após os novos layouts, passaram os 17 testes de navegação e links compartilhados. Essa cobertura é estrutural; a validação visual é feita nas rotas corrigidas.

## Validação no navegador

- Certificados e álbum foram abertos como professor, aluno adulto, responsável e menor, em desktop e celular: 16 combinações verificadas.
- Sidebar visível no desktop, navegação inferior disponível no celular e ausência de rolagem horizontal nessas telas.
- Sem sessão, ambas as rotas exigiram login.
- O evento e as inscrições temporárias usados na verificação foram removidos.

Verificação final: 17 testes passaram, assim como lint, TypeScript, build de produção e `git diff --check`. As correções foram verificadas no ambiente local.
