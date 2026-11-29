# Catálogo real — primeira importação (28/11/2026)

A planilha oficial `lista de produtos (1).xlsx` contém 717 registros. A base preliminar inclui 707 produtos comerciais (439 alimentos, 107 suplementos, 67 cuidados pessoais, 47 chás e infusões, 32 vitaminas e minerais, 15 outros). Os dez códigos 174–177 e 575–580 foram reservados para conferência de materiais de apoio e apresentações. Não foram apagados na origem.

23 fotos reais correspondem visualmente à marca, variante e apresentação; códigos de barras não verificados nas fotos. Fotos são WebP locais em `assets/products/<codigo>.webp`; o identificador é o código de origem. O site não depende de URLs do Drive. As demais fichas não têm foto.

Não exportar estoque, preço, colunas fiscais nem a planilha original para a área pública. Marcas e famílias foram inferidas das descrições e podem ser corrigidas pela loja. O status inicial é sob consulta, sem promessa de estoque em tempo real.

## Atualizações sem backend

1. Preparar CSV UTF-8 com as colunas do arquivo `data/products-template.csv`. Conservar IDs existentes. Associar fotos confirmadas por código; usar `assets/products/<codigo>.webp` ou deixar vazio.
2. Executar `npm run import:csv -- caminho/catalogo.csv --check`.
3. Executar `npm run import:csv -- caminho/catalogo.csv`.
4. Executar `npm run validate` e conferir a prévia com `npm run preview`.
5. Publicar via PR e merge na main após checks verdes. Cloudflare Pages publica automaticamente.
6. Validar o JSON e as imagens por HTTPS no endereço público.

O catálogo publicado não precisa de servidor, banco de dados remoto, plano pago ou chave de API. Para edição pelo dono sem Git, avaliar futuramente um fluxo local de geração de CSV; um painel online seguro seria outro escopo.
