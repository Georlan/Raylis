# Raylis — sistema visual 2.0

## Princípios
Vitrine local mobile-first, não uma loja com checkout. Busca, categorias, resultados e contato antes de decoração. Preservar marca oficial; nunca representar mercadoria inexistente com arte sintética. Sem alegações de saúde, preço, estoque ou endereço não verificados.

## Tokens
- Verde de marca #064714; floresta editorial #153b2a; texto #193c2a.
- Fundo #f7f6f0; branco #ffffff; linha #d8ded4; texto secundário #526357; acento #D5E58D.
- Georgia para título editorial; fonte de sistema na interface. Sem carregamento remoto.
- Espaçamentos em múltiplos de 4 e raio de 8 px para controles.
- Botões principais de pelo menos 44 px de altura, foco visível e estado selecionado distinguível.

## Componentes
Busca imediata, seis categorias em grade responsiva, filtros e ordenação, resultados em duas colunas mobile, diálogo de detalhes, navegação inferior e contato contextual. Fotos cadastradas têm precedência; falta de foto tem placeholder explicitamente identificado.

## Referências e verificação
Baymard: https://baymard.com/research/mcommerce-usability
WCAG 2.2: https://www.w3.org/TR/WCAG22/
Impeccable: https://github.com/pbakaus/impeccable
Vercel Web Interface Guidelines: https://github.com/vercel-labs/agent-skills

Executar npm run validate. Verificar 320, 360, 390, 430, 768 e 1440 px, busca, filtros, paginação, diálogo, teclado, links e estados vazios. Não publicar itens demo como reais. Não declarar WCAG ou Core Web Vitals homologados sem medição.
