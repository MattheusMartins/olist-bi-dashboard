# Olist BI • painel interativo em R e Shiny

A versão [Web](docs/index.html) abre no navegador depois do download. O arquivo contém os dados analíticos, os modelos e os recursos visuais. Para importar outras tabelas ou gerar o Excel com três abas, use o Shiny.

## Início rápido no Windows

1. Extraia o ZIP inteiro para uma pasta local, por exemplo, `Documentos\olist-bi`.
2. Instale o [R para Windows](https://cran.r-project.org/bin/windows/base/) de 64 bits, preferencialmente a versão atual. O iniciador requer R 4.3 ou superior.
3. Dê dois cliques em `INICIAR.bat`. Mantenha a internet conectada na primeira execução para baixar os pacotes do R. O RStudio é opcional.
4. Aguarde o navegador abrir. O painel integra os arquivos e treina os modelos ao abrir a primeira sessão. Deixe a janela do R aberta. Para encerrar, pressione Ctrl+C nela.
5. Se o navegador não abrir, copie o endereço completo exibido na linha `Listening on` da janela do R. A porta é escolhida a cada execução. Se a conexão for recusada, confira se a janela continua aberta e se ocorreu algum erro de instalação. Não abra um endereço antigo.

No macOS, Linux ou Windows com R no PATH, abra o terminal na pasta do projeto e execute `Rscript --vanilla iniciar.R`. No RStudio, abra a pasta como diretório de trabalho e execute `source("iniciar.R", encoding="UTF-8")`. Depois de instaladas as dependências, o processamento local usa os arquivos incluídos.

## Como navegar

A seleção inicial traz 96.478 pedidos entregues. Em **Status**, selecione **Todos** para consultar os 99.441 pedidos. **Limpar filtros** recupera a seleção inicial. Cada filtro no topo pode ser removido pelo ×. Trocar de página mantém a seleção. **Voltar** recupera a etapa anterior, inclusive a página e a busca da lista.

Clique na contagem verde para ir aos pedidos do recorte. A busca nessa lista aceita parte de um ID, cidade, vendedor, produto, meio de pagamento ou categoria. Clique em um título de coluna para ordenar e em uma linha para ver a ficha. **Anterior** e **Próximo** acompanham a ordem da lista. A ficha também leva ao histórico do cliente, incluindo toda a base. Use **Voltar** para recuperar os filtros.

O **Guia de análise** na barra lateral abre três exemplos já configurados. Use o controle **Transições suaves** para ligar ou desligar as animações. A preferência por movimento reduzido do sistema operacional tem prioridade. O ícone de lua alterna entre os temas claro e escuro. Em telas pequenas, o menu abre pelo botão superior esquerdo.

| Página | Uma investigação para experimentar |
| --- | --- |
| Visão executiva | Selecione dez/17 no gráfico, SP e a capital no ranking. Os 5.513 pedidos passam para 2.295 e depois 820. Clique em um dia para reduzir mais. |
| Gestão financeira | Abra Cartão de crédito, selecione uma faixa de parcelas e confira o frete e o total dos pedidos selecionados. |
| Conciliação financeira | Defina a tolerância em reais. Clique em Acima do limite, examine os sinais das diferenças e compare os pagamentos com os itens. |
| Análise comercial | Selecione uma categoria, um produto e um vendedor. Alterne entre valor e unidades ou escolha uma classe da curva ABC. |
| Inteligência logística | Selecione Atrasos, uma faixa de dias e uma rota. Ajuste o número mínimo de entregas e compare o prazo e as notas. |
| Análise de clientes | Selecione Recompra, um segmento e um cliente. Altere o intervalo usado para considerar uma compra recente. |
| Análise geográfica | Selecione uma UF no mapa e um município nos círculos ou na tabela. Troque o indicador entre pedidos, vendas, atrasos e frete. |
| Inteligência preditiva | Simule um prazo diferente, compare o risco estimado e o observado e abra um grupo de teste. Em Demanda semanal, escolha uma semana e veja os pedidos do período. |

## Exportar

- **Excel** e **CSV** incluem todas as linhas correspondentes à busca da lista e à aba ativa, mesmo quando a tabela está paginada. A conciliação abre em Pendências por padrão.
- **Excel detalhado pelo R** reúne os pedidos do recorte e todas as respectivas linhas de itens e pagamentos em três abas. A busca de texto e a aba Pendências da lista não limitam esse arquivo. Para restringi-lo às divergências, clique no cartão Divergências antes de exportar.
- **Salvar em PDF** abre a impressão do navegador. Escolha Salvar como PDF. A saída registra a análise atual e as linhas visíveis. Para bases inteiras, prefira CSV ou Excel.

## Critérios dos indicadores

- A data de compra orienta os filtros. A base vai de 04/09/2016 a 17/10/2018, com cobertura parcial nas extremidades. A última compra com entrega concluída é de 29/08/2018. Meses sem pedidos no recorte não entram nos gráficos.
- O código agrega itens, pagamentos e avaliações separadamente por pedido antes dos cruzamentos. O valor de produtos exclui o frete. O ticket usa o total com frete dos pedidos com itens. Cada pagamento é somado uma vez, independentemente das parcelas. A base não permite apurar lucro, extratos bancários ou o efetivo repasse aos vendedores.
- A conciliação interna subtrai itens e frete dos pagamentos registrados. O cálculo usa centavos. Nos entregues, há 569 diferenças, das quais 246 superam R$ 1,00 em valor absoluto. Um pedido adicional está sem pagamento registrado. São ocorrências para conferência. A ausência de registro não comprova inadimplência.
- Categoria, vendedor, produto e meio de pagamento selecionam pedidos que contêm a combinação escolhida. A visão comercial soma os itens que atendem ao filtro. Os gráficos de modalidade e parcela somam os pagamentos correspondentes. Os indicadores gerais consideram o pedido inteiro.
- A classificação ABC ordena o valor dos itens. A reúne as linhas até alcançar 80% do valor, B completa 95% e C reúne o restante. A linha que cruza o limite permanece na classe em que entrou.
- Atraso significa entrega em dia posterior à previsão. Dos 96.478 pedidos entregues, 96.470 têm datas comparáveis e 6.534 chegaram atrasados. A nota de cada pedido é a média das suas avaliações. As diferenças de nota são associações observadas.
- O cliente é identificado por `customer_unique_id`. A recência mede dias até o fim do período selecionado, limitada à última data da base. A frequência conta compras no recorte. O alto valor usa o percentil 75 dos gastos dos clientes.
- O mapa usa medianas de coordenadas por prefixo de CEP e UF. Mostra até 100 municípios localizados por estado e mais destinos na tabela. As distâncias em linha reta consideram um único vendedor. As divisas vêm de [Natural Earth, Admin 1, escala 1 para 50 milhões](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-1-states-provinces/).

## Limites da análise preditiva

As regressões logísticas em R usam prazo prometido, quantidade, produtos, frete, peso, origem e destino. O treinamento usa compras até fevereiro de 2018 com desfecho conhecido antes de abril. O teste usa pedidos entregues cuja compra ocorreu de abril a julho de 2018. Para notas, são necessários dados de avaliação. Nota baixa significa média até 2 de 5.

No teste nacional, a área sob a curva ROC foi 0,691 para atraso e 0,604 para nota baixa. O modelo de atraso estimou 6,65% em média e o resultado observado foi 3,98%. As probabilidades são exploratórias e podem superestimar o risco. Os cartões resumem o teste nacional. O gráfico aplica os filtros à amostra de validação e permite selecionar um dos cinco grupos.

A previsão semanal compara regressão Ridge e média móvel em quatro cortes de quatro semanas. Cada corte utiliza somente dados anteriores. A referência é o Brasil com todos os status e o valor de produtos sem frete. Os filtros afetam a lista abaixo do gráfico. É uma avaliação retrospectiva de 16 semanas em 2018, sem projeção para a data atual.

## Trocar dados e reproduzir

**Trocar base** aceita os nove CSVs com os nomes e esquemas originais, separados por vírgula e em UTF-8. A carga só muda a sessão aberta. Use **Restaurar base inicial** para desfazer. Para uma alteração permanente, copie o projeto e coloque os nove arquivos descompactados em `dados/` antes de iniciar o R. Os arquivos locais `.csv` têm prioridade sobre os `.csv.gz` distribuídos. Mantenha o conjunto completo para evitar misturar duas bases. Janelas históricas insuficientes desativam os experimentos correspondentes.

A partir da pasta do projeto, com os pacotes instalados, execute os comandos abaixo conforme a necessidade.

```sh
Rscript testes/validar.R
Rscript compilar.R
Rscript gerar_web.R
```

O teste confere os totais da base de demonstração, as relações entre tabelas, o recorte de dezembro de 2017, os modelos e a exportação. A compilação integra os dados e grava `cache/olist.bin`. O terceiro comando produz o HTML autônomo em `docs/index.html` e recompila quando os dados ou as regras de cálculo são mais recentes que o cache.

**Antes de compartilhar** confira qual base foi usada na geração. O HTML incorpora os dados e não depende de senha. Para voltar à demonstração original, retire os CSVs locais da pasta, execute `Rscript compilar.R` e depois `Rscript gerar_web.R`.

## Organização e acesso

- `app.R` contém a aplicação Shiny com bslib, o carregamento por sessão e a comunicação com o navegador.
- `R/base.R` e `R/modelo.sql` integram os CSVs com DuckDB, DBI e dplyr. `R/modelos.R` usa parsnip e yardstick do tidymodels. `R/relatorio.R` gera as planilhas com writexl.
- `www` reúne a interface, os filtros locais, Plotly, Leaflet, ícones, fonte e bibliotecas de exportação e descompressão. As licenças de terceiros ficam em `licencas`. Os IDs de produtos e vendedores são os identificadores disponíveis nos CSVs.

O iniciador local usa apenas `127.0.0.1`. A versão Shiny começa sem senha. Para habilitar acesso individual, configure as duas variáveis de ambiente do processo `OLIST_USUARIO` e `OLIST_HASH` antes de iniciar o R. O segundo valor deve ser o texto devolvido por `sodium::password_store(senha)`. Guarde esse valor fora do projeto. A opção `--vanilla` ignora arquivos pessoais de inicialização. No RStudio, também é possível definir as variáveis na sessão antes de executar `shiny::runApp(".")`.

Para hospedar, use um servidor compatível com Shiny e envie apenas `app.R` e as pastas `R`, `www`, `dados` e `licencas`. Configure o controle de acesso da hospedagem e HTTPS antes de disponibilizar o painel a terceiros. O navegador autorizado recebe a base analítica completa. O HTML independente já contém os dados e não utiliza o login do Shiny. Distribua os arquivos apenas a quem possa acessar a base.

