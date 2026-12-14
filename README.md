# Fakedex

Catálogo estático de 166 Pokémon da região de Serigy, feito com React, TypeScript, Tailwind CSS e Vite. Não depende da API Java, de banco de dados ou de serviços externos para funcionar.

## Desenvolvimento

Use Node.js 22.12+ ou 24 LTS e npm.

```bash
npm ci
npm run dev
```

Abra o endereço mostrado pelo Vite. A ficha inicial fica em `/#pokemon/001`; o catálogo em `/#catalog`. O endereço antigo `fakedex.html` também abre o catálogo. Busca por nome ou número e filtro por tipo estão disponíveis no catálogo.

Na ficha, as setas acima e abaixo da Pokébola mudam de espécie. As teclas direcionais também permitem navegar quando o foco está fora dos controles. Os ícones na faixa verde selecionam a aparência original, shiny e, quando cadastradas, alternativa e alternativa shiny. As aparências sem uma imagem compatível exibem o placeholder. As miniaturas de evolução abrem a espécie correspondente.

## Verificação e publicação

```bash
npm test
npm run build
npm run preview
```

`pokemons.json` é a única referência dos dados nos testes. `npm test` verifica a estrutura do catálogo, números únicos e ordenados, formas, imagens locais válidas e referências de evolução consistentes e sem ciclos. Não depende de relatórios de importação, PDFs ou contagens históricas. O enquadramento visual continua em `src/image-bounds.json`, usado pela interface.

`npm run build` verifica os tipos e gera o site em `dist/`. Publique o conteúdo de `dist/` em uma hospedagem estática; não publique o código-fonte como se fosse o build.

O build usa caminhos relativos e navegação por hash para funcionar também no subdiretório `/fakedex/` do GitHub Pages, sem regras de redirecionamento. O workflow em `.github/workflows/deploy.yml` compila e publica no Pages ao receber um push na `main`. Nas configurações do repositório, selecione **GitHub Actions** como fonte do Pages. Nenhuma publicação é feita apenas ao rodar os comandos localmente.

O teste de navegador opcional está em `tests/frontend.browser.cjs`. Ele exige Playwright e Chromium, e aceita `PLAYWRIGHT_MODULE`, `PLAYWRIGHT_CHROMIUM_EXECUTABLE` e `BASE_URL` para usar instalações existentes.
