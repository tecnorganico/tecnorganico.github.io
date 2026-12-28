# Dicionário visual do Jardim Digital
Data: 27/12/2026 · versão 1.0

## Paleta de referência (tema claro)
Os nomes abaixo são tokens semânticos: escolha a combinação pelo papel (texto, superfície, ação ou foco), não pelo hex isolado. Valores em `style.css`; modos noite/oliva/alto contraste e preferências do leitor continuam independentes.

| Papel | Token | Cor | Uso |
|---|---|---|---|
| Fundo | `--palette-canvas` | `#EEE9DF` | fundo do portal |
| Papel | `--palette-paper` | `#FFFDF8` | superfície de leitura/mensagens |
| Texto principal | `--palette-ink` | `#25362C` | corpo de texto |
| Texto auxiliar | `--palette-muted` | `#46594B` | legenda, metadados, categorias |
| Verde floresta | `--palette-forest` | `#173C31` | peças de compartilhamento e títulos de marca |
| Verde ação | `--palette-green` | `#1E6B58` | cabeçalho, CTA e links do leitor |
| Ocre | `--palette-ochre` | `#E1A154` | acento sobre verde escuro, não texto sobre creme |
| Terra | `--palette-earth` | `#9C4F26` | foco e acento sobre papel |
| Contorno de controle | `--palette-control` | `#637565` | limites de botões e campos |

Combinações calculadas por luminância relativa WCAG 2.2 (aproximadas):
- texto principal/papel 12,58:1; texto auxiliar/papel 7,40:1.
- floresta/papel 11,96:1; papel/verde ação 6,26:1.
- ocre/floresta 5,46:1; terra/papel 5,80:1.
- controle/papel 4,85:1; verde ação/fundo 5,26:1.
- Não usar ocre sobre papel para texto comum. Contraste mínimo de texto comum 4,5:1; texto grande e componentes gráficos/controles 3:1 conforme aplicável. Não dependa só de cor para indicar ação/estado; preserve foco visível e sublinhado/rotulação.

## Composição
- O início mantém a interface de mensageiro; o cabeçalho verde identifica a mesma pessoa em rotas estáticas.
- Páginas editoriais usam papel creme, título curto em fonte serifada local, texto do sistema e espaços entre seções. Título de metadados mantém o nome e contexto.
- Nas páginas densas, preserve preferências de fonte, coluna, fundo, espaçamento e modo foco. Não force serifas quando o leitor escolhe outra fonte.
- Menus inferiores, navegação contextual e arquivos permanecem acessíveis sem JavaScript; não duplicar a chamada principal nem esconder a cronologia histórica.
- Fotos devem ter função editorial e ALT descritivo. Usar apenas imagens autorizadas; não atribuir créditos nem localização sem confirmação. A foto pessoal 6.jpg foi selecionada para Ensaios por seu caráter contemplativo, sem especificar o lugar. Outras rotas não recebem imagens decorativas por padrão.
- Derivadas web: originais preservados fora do site, versões responsivas WebP, sem EXIF/GPS, lazy-loading e prioridade baixa. Cartões sociais em JPEG separados, não carregados na navegação comum, 1200×630, até 300 kB neste projeto. Capa de artigo só vira preview próprio se JPEG/PNG local, dimensões e ALT válidos; fallback de marca automático.

## Metadados sociais
OG/Twitter e canonical são HTML estático, com URL absoluta, ALT, tipo e dimensões extraídos do arquivo real. Cada rota tem título/descrição próprios; mecanismo de busca pode selecionar outro trecho. A aplicação WhatsApp pode manter cache ou ter a configuração de prévias desativada; não há garantia de aparência idêntica entre serviços.

Referências: [Open Graph](https://ogp.me/), [Google Search — snippets](https://developers.google.com/search/docs/appearance/snippet), [WCAG 2.2](https://www.w3.org/TR/wcag/), [USWDS color tokens](https://designsystem.digital.gov/design-tokens/color/overview/), [USWDS theme tokens](https://designsystem.digital.gov/design-tokens/color/theme-tokens/), [Meta — compartilhamento](https://developers.facebook.com/docs/sharing/webmasters/), [WhatsApp — desativar prévias](https://faq.whatsapp.com/445453537819972/).
