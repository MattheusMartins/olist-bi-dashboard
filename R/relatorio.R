# O relatório inclui todas as linhas relacionadas aos pedidos selecionados.
relatorio <- function(base, incluir, arquivo) {
  stopifnot(length(incluir) == nrow(base$p), is.logical(incluir), !anyNA(incluir))
  p <- base$p[incluir, ]
  i <- base$i[incluir[base$i$idx + 1L], ]
  f <- base$f[incluir[base$f$idx + 1L], ]
  abas <- list(
    Pedidos = with(p, data.frame(
      Pedido=id, Cliente=cliente, Compra=compra, Hora=hora, Status=rotulo,
      UF=uf, Cidade=cidade, Itens=itens, Origem=origem, Produtos=produtos/100,
      Frete=frete/100, Total=valor/100, Pagamento=pago/100, Diferença=dif/100,
      Aprovação=aprovacao, Envio=envio, Previsão=prevista, Entrega=entrega,
      Atraso_dias=pmax(0,as.integer(entrega-prevista)), Nota=nota,
      Distância_km=round(km,1), check.names=FALSE)),
    Itens = with(i, data.frame(
      Pedido=id, Linha=linha, Produto=produto, Categoria=cat, Vendedor=vendedor,
      UF=origem, Cidade=vendedor_cidade, Limite_envio=limite, Peso_g=peso_g,
      Preço=preco/100, Frete=frete/100)),
    Pagamentos = with(f, data.frame(
      Pedido=id, Sequência=sequencia, Meio=tipo, Parcelas=parcelas, Valor=valor/100))
  )
  if (packageVersion("writexl") < "2.0.0") {
    writexl::write_xlsx(abas,arquivo)
    return(invisible(arquivo))
  }
  props <- writexl::xl_properties(
    author="Olist BI",title="Conferência dos pedidos",
    header_format=writexl::xl_font(bold=TRUE,color="#FFFFFF") + writexl::xl_fill(background="#152A44"),
    header_row_height=22,date_format=writexl::xl_num_format("dd/mm/yyyy"))
  moeda <- writexl::xl_num_format('"R$" #,##0.00;[Red]-"R$" #,##0.00')
  folhas <- lapply(abas, function(x) {
    colunas <- lapply(seq_along(x),function(j){
      nome <- names(x)[j]
      largura <- if(nome %in% c("Pedido","Cliente","Produto","Vendedor","Categoria")) 39 else
                 if(nome %in% c("Cidade","Meio")) 28 else 17
      estilo <- if(nome %in% c("Produtos","Frete","Total","Pagamento","Diferença","Preço","Valor")) moeda else NULL
      writexl::xl_col_spec(j,width=largura,format=estilo)
    })
    writexl::xl_sheet(x,cols=colunas,freeze="B2",gridlines=FALSE,
                      tab_color="#265FD7",autofilter=TRUE)
  })
  writexl::write_xlsx(writexl::xl_workbook(folhas,properties=props),arquivo)
}
