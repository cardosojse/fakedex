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

## Dados e imagens

- `pokemons.json`: única fonte de dados do catálogo, importada e verificada pelo TypeScript.
- `public/images/catalog/`: imagens atuais importadas do ZIP, identificadas pelo número regional e pelos sufixos `_s` (shiny) e `_e` (alternativa).
- `public/images/pkmn-img/placeholder.png`: imagem para aparências ainda sem arquivo.
- `public/images/pkmn-img/` e `public/images/pkmn-img-shiny/`: arquivos antigos preservados.
- `public/images/pkmn-type/`: ícones dos tipos.
- `src/types.ts`: formato dos objetos.
- `src/image-bounds.json`: enquadramento visual das imagens com margens transparentes, sem alterar os arquivos originais.
- `src/styles.css`: paleta, tema Tailwind e composição responsiva.

Os dados seguem o documento de referência `CONCEITO + DEX ENTRY-1.pdf`, com 166 posições regionais. Nomes, categorias, habilidades (incluindo as ocultas), medidas, tipos e os 20 textos `FLAVOR` foram transcritos do PDF. Não foram acrescentados stats, movesets ou informações de fontes externas.

As categorias são exibidas em inglês, com tradução dos termos em português e correção de grafia. Por atualização do autor, a posição 098 usa Morutindra, categoria Graceful Pokémon e tipos Flying / Dragon. Os nomes exibidos omitem as indicações regionais, de sexo e de forma; as formas nomeadas continuam identificadas na legenda abaixo da ilustração.

Campos não preenchidos no PDF são `null`; tipos não definidos são `[]`. A interface mostra “Not specified” nesses casos e exibe a descrição somente quando existe. As observações e as páginas de origem estão em `scripts/catalog-source.json`.

O PDF pula 095 e imprime 096 tanto em Rosagarta quanto em Hesalyda: o catálogo usa Rosagarta em 095 e Hesalyda em 096, preservando a ordem. Entradas repetidas de Drifblim (075), Oinkologne (124), Stray Dog (162) e Stray Cat (163) são formas alternativas da mesma espécie. As informações específicas de forma ficam em `forms`, e o sumário acompanha a variante selecionada.

As divergências do próprio documento foram preservadas e registradas no relatório de origem: a lista explícita “Habilidades” tem prioridade sobre notas no título; a habilidade `T (2)` de Ankushak permanece pendente de definição. Os nomes conceituais ainda não finalizados foram mantidos, sem inventar nomes oficiais.

Os arquivos atualizados `drive-download-20261211T234102Z-1-001.zip` e `SHINY-20261211T234040Z-1-001.zip`, junto às artes válidas de `IMAGENS INDIVIDUAIS-20261211T031735Z-1-001.zip`, fornecem 129 imagens originais, 109 shiny, 2 alternativas e 2 alternativas shiny. Os arquivos atualizados têm prioridade sobre as imagens anteriores, e a pasta `SHINY` atualizada usa a numeração corrigida. O nome `19_s.png` é normalizado para `019_s.png`; `162_e_s.png` e `163_e_s.png` são cadastrados em `altFormShiny`, com sufixo `_es`. Artes anteriores conferidas são preservadas quando não há substituição. Não são usadas artes beta nem shinys antigos sem correspondência confirmada. O arquivo `scripts/catalog-images.json` registra os arquivos de origem, hashes e imagens antigas omitidas.

A seção Evolution mostra os tipos de cada etapa, setas de evolução e os níveis ou métodos informados em `CONCEITO + DEX ENTRY-2.pdf`. As condições ficam em `evolution[].level` e `evolution[].method`; `evolvesFrom` identifica a etapa anterior e permite ramificações. Valores ausentes permanecem sem legenda. Formas alternativas têm setas de ida e volta e podem ser selecionadas nessa seção. A transcrição e as ressalvas do documento estão em `scripts/catalog-evolutions.json`.

As aparências restantes mantêm `images/pkmn-img/placeholder.png`. As imagens nas cadeias evolutivas acompanham a imagem original de cada espécie. Os arquivos antigos permanecem disponíveis e os emblemas dos tipos continuam usando suas imagens específicas.

Para adicionar imagens posteriormente, substitua `img` e `shiny` no objeto. Nas quatro espécies com variantes documentadas, use também `altForm` e `altFormShiny`; `forms` guarda apenas os dados específicos da forma. Atualize `evolution[].img` quando incluir ilustrações nas cadeias evolutivas.

Para atualizar uma espécie, edite seu objeto no JSON e coloque os arquivos na pasta correspondente em `public/images`. Os caminhos no JSON começam com `images/`, sem `/` inicial e sem `public/`. Atualizações exigem novo build e publicação. Se trocar ou adicionar ilustrações, execute `python3 scripts/image-bounds.py` (requer Pillow) para atualizar o enquadramento; arquivos novos sem metadados continuam funcionando com enquadramento padrão.

## Verificação e publicação

```bash
npm test
npm run build
npm run preview
```

`npm test` verifica as 166 espécies, as referências de evolução e a existência de todas as imagens. `npm run build` verifica os tipos e gera o site em `dist/`. Publique o conteúdo de `dist/` em uma hospedagem estática; não publique o código-fonte como se fosse o build.

O build usa caminhos relativos e navegação por hash para funcionar também no subdiretório `/fakedex/` do GitHub Pages, sem regras de redirecionamento. O workflow em `.github/workflows/deploy.yml` compila e publica no Pages ao receber um push na `main`. Nas configurações do repositório, selecione **GitHub Actions** como fonte do Pages. Nenhuma publicação é feita apenas ao rodar os comandos localmente.

O teste de navegador opcional está em `tests/frontend.browser.cjs`. Ele exige Playwright e Chromium, e aceita `PLAYWRIGHT_MODULE`, `PLAYWRIGHT_CHROMIUM_EXECUTABLE` e `BASE_URL` para usar instalações existentes.
