source("R/modelos.R",encoding="UTF-8",local=TRUE)
dic <- jsonlite::fromJSON("R/dicionario.json",simplifyVector=FALSE)
arquivos <- unlist(dic$ARQUIVOS)
textos <- function(x,tabela,padrao=x) {
  v <- unname(unlist(tabela)[x])
  ifelse(is.na(v),padrao,v)
}

integrar <- function(caminhos) {
  stopifnot(all(names(arquivos) %in% names(caminhos)), all(file.exists(caminhos)))
  con <- DBI::dbConnect(duckdb::duckdb(),dbdir=":memory:",bigint="numeric")
  on.exit(DBI::dbDisconnect(con,shutdown=TRUE),add=TRUE)
  sql <- function(x) DBI::dbExecute(con,x)
  consulta <- function(x) DBI::dbGetQuery(con,x)
  sql("SET threads=3")
  sql("SET TimeZone='UTC'")
  for (nome in names(arquivos)) {
    arquivo <- DBI::dbQuoteString(con,normalizePath(caminhos[[nome]],winslash="/",mustWork=TRUE))
    sql(sprintf("CREATE TEMP VIEW %s AS SELECT * FROM read_csv(%s, header=true, all_varchar=true, delim=',',quote='\"',escape='\"')",nome,arquivo))
  }
  comandos <- paste(readLines("R/modelo.sql",encoding="UTF-8",warn=FALSE),collapse="\n")
  for(cmd in strsplit(comandos,";",fixed=TRUE)[[1]]) if(nzchar(trimws(cmd))) sql(cmd)
  p <- consulta("SELECT * EXCLUDE (compra,prevista,envio,aprovacao,entrega,resposta),
    compra::DATE AS compra, prevista::DATE AS prevista, envio::DATE AS envio,
    aprovacao::DATE AS aprovacao, entrega::DATE AS entrega, resposta::DATE AS resposta,
    strftime(compra,'%H:%M') AS hora FROM pedido ORDER BY compra, id")
  i <- consulta("SELECT * EXCLUDE (lat,lon) FROM item ORDER BY id, linha")
  f <- consulta("SELECT * FROM pagamento ORDER BY id, sequencia")
  totais <- consulta("SELECT (SELECT count(*) FROM ordens) np,
    (SELECT count(*) FROM linhas) ni, (SELECT count(*) FROM recebimentos) nf")
  if (anyDuplicated(p$id) || anyNA(p$id) || anyNA(p$compra) || anyNA(p$cliente) ||
      anyNA(p$uf) || anyNA(p$status) || !nrow(p) || anyDuplicated(i[c('id','linha')]) ||
      !all(c(nrow(p),nrow(i),nrow(f))==unlist(totais)) || anyNA(i$preco) || anyNA(i$frete) || anyNA(f$valor))
    stop("Há chaves repetidas, ausentes ou registros incompatíveis nos arquivos.")
  for(par in list(c("produtos","preco"),c("frete","frete"),c("pago","valor"))) {
    fonte <- if (par[2]=="valor") f else i
    if(sum(p[[par[1]]],na.rm=TRUE) != sum(fonte[[par[2]]],na.rm=TRUE)) stop("Totais inconsistentes.")
  }
  p$promessa <- as.integer(p$prevista-p$compra)
  p$valor <- p$produtos+p$frete
  p$dif <- p$pago-p$valor
  i$cat <- textos(i$categoria,dic$CATEGORIAS,sub("^([a-z])","\\U\\1",gsub("_"," ",i$categoria),perl=TRUE))
  i$cat[is.na(i$cat)] <- "Sem categoria"
  i$idx <- match(i$id,p$id)-1L
  f$idx <- match(f$id,p$id)-1L
  if(anyNA(i$idx)||anyNA(f$idx)) stop("Existem itens ou pagamentos sem pedido.")
  f$tipo <- textos(f$meio,dic$PAGAMENTO)
  list(p=p,i=i,f=f)
}

# O projeto distribui os dados compactados. Um CSV local com o mesmo nome tem prioridade.
fontes_locais <- function(pasta="dados") {
  paths <- file.path(pasta,unname(arquivos))
  setNames(ifelse(file.exists(paths),paths,paste0(paths,".gz")),names(arquivos))
}
preparar <- function(pasta="dados", caminhos=fontes_locais(pasta)) {
  t <- integrar(caminhos)
  p <- t$p
  i <- t$i
  f <- t$f
  ajustar_seguro <- function(expr) tryCatch(expr,error=function(e) {
    warning("Amostra insuficiente para um dos experimentos. ",conditionMessage(e))
    NULL
  })
  modelos <- list(atraso=ajustar_seguro(ajustar(p,"atraso")),nota=ajustar_seguro(ajustar(p,"nota")),
                  semanas=ajustar_seguro(projecao(p)))
  cat("Pedidos",nrow(p)," · Itens",nrow(i)," · Pagamentos",nrow(f),"\n")
  p$rotulo <- textos(p$status,dic$STATUS)
  # Índices compactos evitam repetir IDs extensos e mantêm as ligações originais.
  pedidos <- with(p,data.frame(id,compra=as.integer(compra),cliente,uf,cidade,rotulo,
    prevista=as.integer(prevista),entrega=as.integer(entrega),envio=as.integer(envio),
    aprovacao=as.integer(aprovacao),nota,km=round(km,1),hora,origem,peso=round(peso,3),resposta=as.integer(resposta)))
  pr <- i[!duplicated(i$produto), c("produto","cat","peso_g","fotos","categoria_en")]
  lojas <- i[!duplicated(i$vendedor), c("vendedor","origem","vendedor_cidade")]
  itens <- with(i,data.frame(idx,produto=match(produto,pr$produto)-1L,vendedor=match(vendedor,lojas$vendedor)-1L,
                 preco,frete,limite=as.integer(limite)))
  pts <- p[!is.na(p$lat) & !is.na(p$lon),] |>
    dplyr::mutate(chave=paste0(uf,"|",tolower(iconv(cidade,to="ASCII//TRANSLIT")))) |>
    dplyr::group_by(chave) |>
    dplyr::summarise(y=round(median(lat),4),x=round(median(lon),4),.groups="drop")
  cidades <- setNames(Map(c,pts$y,pts$x),pts$chave)
  obj <- list(cidades=cidades,pedidos=pedidos,itens=itens,pagamentos=f[c("idx","tipo","parcelas","valor")],
              produtos=pr,lojas=lojas,modelos=modelos)
  json <- jsonlite::toJSON(obj,dataframe="values",auto_unbox=TRUE,digits=10,na="null",null="null",force=TRUE)
  bin <- memCompress(charToRaw(enc2utf8(json)),type="gzip")
  list(bin=bin,p=p,i=i,f=f,modelos=modelos)
}
