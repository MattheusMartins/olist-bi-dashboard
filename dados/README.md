# Base de demonstração

A Olist disponibilizou o [Brazilian E-Commerce Public Dataset by Olist](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce) no Kaggle sob a licença [Creative Commons Atribuição-NãoComercial-CompartilhaIgual 4.0 Internacional](https://creativecommons.org/licenses/by-nc-sa/4.0/). A base adaptada neste projeto, incluindo os dados preparados para a visualização Web, mantém essa licença.

Os nove arquivos de demonstração estão compactados em gzip. O DuckDB lê os arquivos diretamente. Para as avaliações, a cópia de demonstração omite os campos de texto livre `review_comment_title` e `review_comment_message`. As 99.224 linhas, as chaves, as notas e as datas foram preservadas. A integração com os demais arquivos e os cálculos podem ser consultados em [modelo.sql](../R/modelo.sql) e [base.R](../R/base.R).

| Arquivo | Unidade de análise |
| --- | --- |
| `olist_orders_dataset.csv.gz` | Pedido e datas das etapas |
| `olist_order_items_dataset.csv.gz` | Item, vendedor, preço e frete |
| `olist_order_payments_dataset.csv.gz` | Registro de pagamento por pedido |
| `olist_order_reviews_dataset.csv.gz` | Avaliação do pedido |
| `olist_customers_dataset.csv.gz` | Cliente associado à compra e identificador de recompra |
| `olist_products_dataset.csv.gz` | Produto e atributos físicos |
| `olist_sellers_dataset.csv.gz` | Vendedor e localização cadastrada |
| `olist_geolocation_dataset.csv.gz` | Coordenadas por prefixo de CEP |
| `product_category_name_translation.csv.gz` | Correspondência entre nomes de categorias |

## Usar outra base

Para testar uma base compatível, use **Trocar base** no Shiny e selecione os nove CSVs sem compactação. Essa troca vale apenas para a sessão aberta. Também é possível colocar os CSVs descompactados nesta pasta. Eles têm prioridade sobre os arquivos de demonstração. Consulte o [guia](../GUIA.md) antes de gerar novamente a versão Web.
