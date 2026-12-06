# Fakedex Web

Frontend em React, TypeScript e Tailwind CSS, com Vite. Catálogo e detalhes são
públicos; o gerenciamento exige login e usa a API para cadastrar, editar e excluir
espécies. Nenhum dado antigo é importado.

## Desenvolvimento

Requisitos: Node.js 22.12+ (recomendado 24 LTS) e npm.

```bash
npm ci
npm run dev
```

Abra http://localhost:5173. Inicie a API separadamente em http://127.0.0.1:8080;
o Vite encaminha `/api` para ela, incluindo os cookies de sessão. Para mudar a
porta do backend, ajuste os proxies em `vite.config.ts`.

| URL | Tela |
| --- | --- |
| `/` ou `/index.html?number=...` | Detalhes, busca e navegação entre espécies |
| `/fakedex.html` | Catálogo público |
| `/manage.html` | Gerenciamento protegido |
| `/login.html` | Login |

## Estrutura

- `src/pages/`: catálogo, detalhes, gerenciamento e login.
- `src/components/`: componentes compartilhados e controle de acesso.
- `src/hooks/`: consultas paginadas e sincronização da URL.
- `src/api.ts` e `src/types.ts`: cliente HTTP e contrato tipado.
- `src/tailwind.css`: apenas a importação do Tailwind; sem CSS personalizado.
- `public/images/`: imagens disponíveis em `/images/` no navegador.
- `legacy/`: dados antigos preservados como referência; não carregados nem incluídos no build.

A interface trata banco vazio, carregamento, falhas e nova tentativa. O
formulário preserva alterações ao expirar a sessão. Login/logout usam cookies
HttpOnly e CSRF da API; credenciais de administrador pertencem somente ao backend.

## Build e testes

```bash
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

O build fica em `dist/`. Os testes executam as páginas compiladas com uma API
simulada, sem escrever no banco. `PLAYWRIGHT_MODULE` e
`PLAYWRIGHT_CHROMIUM_EXECUTABLE` permitem usar instalações existentes.

Para servir frontend e API no mesmo processo, mantenha os projetos como pastas
irmãs e execute `mvn -Pwith-web package` em `../fakedex-api` após construir o web.
Em produção, sirva `dist/` e encaminhe `/api` ao backend na mesma origem, ou use o
JAR com o perfil `with-web`.

## Git

Esta pasta preserva o histórico e o remoto do projeto original:
https://github.com/cardosojse/fakedex.git. O nome local `fakedex-web` não altera o
repositório de destino. A API fica em outra pasta e não entra nos commits deste
repositório.
