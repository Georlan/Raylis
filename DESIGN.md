# Raylis — sistema visual 3.0: mercearia editorial

## Produto e público
Vitrine digital de produtos naturais em Jaguaribara, Ceará. Visitante no celular encontra um item, explora alternativas e consulta a loja; não há checkout. Catálogo real de 707 itens, 23 fotos na entrega inicial. Não inventar preço, estoque, depoimentos, alegações de saúde ou imagens de produtos.

## Direção visual
Evolução da identidade oficial: verde botânico, papel quente, separadores de prateleira e fotografia real. O design deve lembrar uma mercearia contemporânea, não um painel SaaS. Fraunces variável para títulos editoriais; Manrope variável para a interface e leitura. Ambas locais em WOFF2, licenças OFL ao lado dos arquivos, sem requisições externas. Paleta #064714, #234530, #47753d, #f8f5eb, #e6ead6, #f0eadb e #586453. Ícones próprios lineares. Sem gradientes, sombras decorativas, fotos artificiais ou grandes cartões vazios.

## UX
Busca na primeira tela e atalhos reais; relevância prioriza nome e marca, reconhece creatine/creatina. Categoria e tipo de produto, marca, foto, ordenação; disponibilidade escondida quando todos os registros têm o mesmo status. URL guarda filtros. Seleção de produtos fotografados por marcas, não apresentada como bestseller. Listagem compacta com foto ou ícone discreto, nomes formatados só na apresentação, consulta contextual e SKU original preservados. Contatos oficiais e navegação inferior. Sem backend, dependências novas ou cobrança recorrente.

## Verificação
Impeccable (frontend, craft floor, typeset): https://github.com/pbakaus/impeccable
Baymard: https://baymard.com/research/mcommerce-usability e https://baymard.com/research/ecommerce-product-lists
WCAG 2.2: https://www.w3.org/TR/WCAG22/
Executar npm run validate e testar 320, 360, 390, 430, 768, 1440 px; busca, tipo, foto, modal, teclado, demo e WhatsApp. Não declarar auditoria WCAG ou Lighthouse completa sem medir.
