# Olist BI | Finanças e logística no e-commerce

Painel interativo em **R e Shiny** para analisar 99.441 pedidos da Olist. Os filtros acompanham a navegação entre oito páginas. Selecione o destino no mapa e abra um pedido na tabela para conferir itens, frete, pagamentos, datas de entrega e avaliações.

[Versão Web para download](docs/index.html) · [Guia de uso](GUIA.md) · [Consultas SQL](R/modelo.sql) · [Testes](testes/validar.R)

![Visão executiva com valor dos produtos, pedidos entregues, ticket médio, pontualidade, vendas mensais e ranking por estado](docs/prints/visao-executiva.png)

## Duas perguntas que o painel responde

### Por onde começar a conciliação?

Dos 96.478 pedidos entregues, 569 apresentaram diferença entre os pagamentos e a soma de produtos e frete. As diferenças em valor absoluto somam R$ 3.233,00.

Ao selecionar **Conciliação financeira → Acima do limite** com tolerância de R$ 1,00, restam **246 pedidos**. Eles concentram R$ 3.224,33, ou **99,73% do valor a conferir**. Há ainda um pedido entregue sem registro de pagamento, tratado separadamente. A conferência compara os arquivos da plataforma e não permite concluir que houve perda financeira.

### Como as avaliações variam com o atraso?

Entre os pedidos avaliados com datas de entrega comparáveis, a nota média foi **4,29 de 5** para entregas no prazo e **2,27** para as atrasadas. Essa comparação mostra uma associação. Outros fatores também podem influenciar a nota.

No **Guia de análise**, clique em **Onde estão os atrasos?**. O mapa mostra 1.495 pedidos atrasados no estado do Rio de Janeiro. Selecione a capital para chegar a 706 pedidos e abra **Gestão financeira** para investigar o frete dessas mesmas compras.

![Mapa no tema escuro com 1.495 entregas atrasadas no estado do Rio de Janeiro e distribuição por município](docs/prints/atrasos-rj.png)

## As oito páginas

Cada link abre uma captura real da página.

| Página | O que explorar |
| --- | --- |
| [Visão executiva](docs/prints/visao-executiva.png) | Vendas mensais, ticket médio e entregas no prazo |
| [Gestão financeira](docs/prints/gestao-financeira.png) | Produtos, frete, meios de pagamento e parcelas no cartão |
| [Conciliação financeira](docs/prints/conciliacao-financeira.png) | Diferenças por pedido, valor absoluto e tolerância ajustável |
| [Análise comercial](docs/prints/analise-comercial.png) | Curva ABC, categorias, produtos e vendedores |
| [Inteligência logística](docs/prints/inteligencia-logistica.png) | Dias de atraso, rotas, frete e notas dos clientes |
| [Análise de clientes](docs/prints/analise-de-clientes.png) | Recência, frequência, gasto e histórico de compras |
| [Análise geográfica](docs/prints/analise-geografica.png) | Distribuição por estado e cidade em um mapa interativo |
| [Inteligência preditiva](docs/prints/inteligencia-preditiva.png) | Simulação de risco de atraso, notas baixas e previsão semanal |

## Como executar

### No navegador

Baixe [docs/index.html](docs/index.html) e abra o arquivo em um navegador moderno. O painel funciona offline com os dados incorporados. A seleção inicial mostra os **96.478 pedidos entregues**. Escolha **Todos** em **Status** para consultar os **99.441 pedidos** da base.

### Com R e Shiny

Extraia o projeto completo e instale o [R](https://cran.r-project.org/) 4.3 ou superior. No Windows, abra `INICIAR.bat`. Em um terminal na pasta do projeto, use o comando abaixo.

```sh
Rscript --vanilla iniciar.R
```

A primeira execução requer internet para instalar os pacotes. Mantenha o processo aberto enquanto usa o painel. O Shiny permite trocar a base por sessão e exportar um Excel com três abas ligadas pelo ID do pedido. As duas versões oferecem CSV, Excel e impressão em PDF.

## Como os cálculos funcionam

- O **DuckDB** lê nove tabelas em CSV compactadas. O SQL soma os 112.650 itens e os 103.886 registros de pagamento separadamente antes de juntar os totais por pedido. Isso evita duplicações quando uma compra tem vários produtos e meios de pagamento.
- A **conciliação** usa valores em centavos. A diferença de cada pedido é o total dos pagamentos menos produtos e frete. O ticket médio inclui frete e considera apenas pedidos com itens.
- O **atraso** começa no dia seguinte à previsão de entrega. Dos 96.470 pedidos entregues com datas comparáveis, 6.534 chegaram depois do prazo.
- As **regressões logísticas** estimam o risco de atraso e de nota até 2. O teste temporal usa compras de abril a julho de 2018. A área sob a curva ROC foi 0,691 para atraso e 0,604 para nota baixa. A previsão semanal compara regressão Ridge com média móvel. Os resultados são históricos e exploratórios.

O [guia técnico](GUIA.md) detalha as regras, a validação e as limitações dos modelos. A interface usa **bslib, JavaScript, Plotly e Leaflet**. O processamento combina **R, SQL, DuckDB e dplyr**. Os modelos usam **parsnip e yardstick**, do ecossistema tidymodels.

## Testes e versão Web

Depois de instalar as dependências, execute na raiz do projeto.

```sh
Rscript testes/validar.R
Rscript compilar.R
Rscript gerar_web.R
```

O primeiro comando confere totais, relacionamentos, filtros, modelos e a exportação para Excel. Os dois seguintes integram os dados e geram `docs/index.html`. A pasta `docs/` pode ser servida como site estático. O aplicativo Shiny é executado separadamente.

## Fontes e créditos

Projeto independente de análise de dados. Os pedidos abrangem setembro de 2016 a outubro de 2018, com cobertura parcial nas extremidades do período.

- [Brazilian E-Commerce Public Dataset by Olist](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce), disponibilizado pela Olist sob [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). A mesma licença se aplica à base adaptada e aos dados incorporados à versão Web. Consulte as [alterações na base](dados/README.md).
- Limites geográficos do [Natural Earth, Admin 1](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-1-states-provinces/).
- [Licenças das bibliotecas, ícones e fonte](licencas/).
