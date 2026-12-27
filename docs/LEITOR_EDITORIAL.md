# Portal autoral — implementação editorial, fase 1

Data: 26/12/2026, 21h32 (America/Sao_Paulo). Código em preparação; não implica publicação em produção.

## Criar um texto sem ajuda externa

No Pages CMS, escolha Publicações — blogue, preencha título, slug, data, resumo e categorias. No corpo, escreva títulos com `##` e subtítulos com `###`. O sumário, links internos e versão Markdown para download são automáticos. O título principal é fornecido pelo campo Título.

Exemplo:

    ## Introdução

    Texto e [referência](https://example.org).

    ### Uma questão importante

    ## Considerações

O Markdown aceita ênfase, listas, tabelas, código, citações e notas de rodapé. Use imagens públicas na pasta assets/media e texto alternativo. Imagens remotas abrem como links, sem carregamento automático. HTML bruto fica desabilitado.

O repositório é público: rascunhos inéditos e documentos privados permanecem fora dele. Não inserir dado pessoal ou material de terceiros sem autorização.

## Leitor inicial

Barra expansível, visível por padrão, fonte/tamanho/tema/espaçamento/largura, modo foco, progresso, retomada e preferências locais. Fontes locais Atkinson Hyperlegible e OpenDyslexic (OFL); controles não dependem de serviço remoto. A escolha da fonte é individual.

## Próximas fases

Ajustes essenciais globais; arquitetura das seções Pesquisas, Ensaios, Publicações acadêmicas e Ensino; mídia áudio/vídeo sob demanda, materiais de download e conteúdo interativo controlado; notas, marcadores, busca no texto, exportação, e validação de acessibilidade em dispositivo real. Publicar apenas após revisão. Manter Markdown como fonte e verificar backup no Marginália.

## Seções e edição
O campo **Seção editorial** determina onde um texto aparece: Pesquisas, Ensaios e divulgação, Publicações acadêmicas, Ensino e materiais ou Caderno de pesquisa. Textos antigos sem seção entram em Ensaios. Categorias continuam opcionais. A busca local usa título, resumo, categorias e corpo do texto; não consulta servidor externo.

As seções também têm endereços próprios para abrir diretamente, sem JavaScript, além da navegação conversacional. O currículo e portfólio permanecem nos endereços anteriores.

## Mídia e documentos
No campo de mídias, informe título acessível, tipo e caminho. Arquivos locais ficam em `/assets/media/` e devem ser carregados no repositório **somente quando autorizados para publicação**. Para áudio, inclua transcrição; para vídeo local, forneça legendas WebVTT. Links do YouTube podem ser usados explicitamente e só conectam ao provedor se a pessoa clicar no botão de carregamento. Há um link direto alternativo. PDFs e outros formatos de documentos podem ser listados para download. Não há reprodução automática nem HTML bruto.

## Preferências e anotações
Ajustes globais de tema, fonte, tamanho e movimento ficam no navegador. Artigos têm controles específicos e independentes, com barra recolhível. O leitor guarda posição aproximada, marcador por seção e notas no dispositivo; exportação em Markdown não depende de cadastro. Em navegador privado ou ao limpar dados, as preferências podem desaparecer; exporte antes.

## Fluxo editorial
Mantenha textos inéditos no acervo privado. O repositório GitHub é público, inclusive na branch de teste. O CMS é apenas uma interface do GitHub, não um banco de documentos privados. Revisar cada mídia, consentimento, textos alternativos, referências e licença antes de enviar. Publicação no site somente depois da aprovação. Para revisar um texto já público, preserve atribuição, links e data original.

## Na mídia — clipping
Use a seção `midia` para registrar notícias e reportagens nas quais o autor participou, foi entrevistado, citado ou mencionado. Preencha veículo, título original, data (sem inventar dia se a fonte só informa mês), URL e tipo de participação; autoria da fonte quando identificada. O campo data editorial marca a inclusão no acervo. Resuma com palavras próprias; não republicar texto, fotos ou áudio de terceiros sem licença ou autorização específica. Preserve o link original e diferencie coautoria de entrevista/menção. Cada registro tem sua própria página e arquivo Markdown; a ordem usa a data original.

## Navegação simplificada — 27/12/2026

A página de entrada tem cinco caminhos, concentrados no rodapé: sobre e portfólio (inclui competências), textos e pesquisas (inclui ensaios, publicações acadêmicas, caderno de pesquisa e acervo completo), ensino e materiais, na mídia e fale comigo. As URLs existentes continuam disponíveis, sem alteração no sitemap. O acesso global fica em um único controle inferior; o leitor mantém os ajustes recolhíveis na parte inferior. A navegação sem JavaScript usa os mesmos cinco caminhos.
