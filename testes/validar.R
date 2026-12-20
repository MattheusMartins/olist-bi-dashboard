# Rode a partir da raiz do projeto com Rscript testes/validar.R
source("R/base.R",encoding="UTF-8")
source("R/relatorio.R",encoding="UTF-8")
b <- preparar()
stopifnot(nrow(b$p)==99441L, nrow(b$i)==112650L, nrow(b$f)==103886L,
          !anyDuplicated(b$p$id),length(b$bin)>100000L)
p <- subset(b$p,status=="delivered")
stopifnot(nrow(p)==96478L,length(unique(p$cliente))==93358L,
          sum(p$itens)==110197L, sum(p$produtos)==1322149811,
          sum(p$frete)==219827564, sum(p$pago,na.rm=TRUE)==1542246177,
          sum(p$dif!=0,na.rm=TRUE)==569L, sum(abs(p$dif),na.rm=TRUE)==323300L, sum(is.na(p$pago))==1L,
          sum(!is.na(p$entrega))==96470L, sum(p$entrega>p$prevista,na.rm=TRUE)==6534L)
rio <- subset(p,uf=="RJ" & !is.na(entrega) & entrega>prevista)
stopifnot(nrow(rio)==1495L,sum(rio$cidade=="rio de janeiro")==706L)
a <- subset(p,format(compra,"%Y-%m")=="2017-12")
stopifnot(nrow(a)==5513L,sum(a$uf=="SP")==2295L,sum(a$uf=="SP" & a$cidade=="sao paulo")==820L)
idx <- with(b$p,status=="delivered" & !is.na(dif) & abs(dif)>100L)
stopifnot(sum(idx)==246L,sum(idx[b$i$idx+1L])==276L,sum(idx[b$f$idx+1L])==257L,
          sum(abs(b$p$dif[idx]))==322433L)
for (modelo in c("nota","atraso")) {
  m <- b$modelos[[modelo]]
  stopifnot(!is.null(m),m$treino>50000L,m$teste>25000L,
            is.finite(m$auc),m$auc>.5,m$auc<.8,length(m$cortes)==4L)
}
stopifnot(nrow(b$modelos$semanas$valor)==16L,nrow(b$modelos$semanas$pedidos)==16L)
xlsx <- tempfile(fileext=".xlsx")
relatorio(b,idx,xlsx)
arq <- utils::unzip(xlsx,list=TRUE)$Name
stopifnot(all(paste0("xl/worksheets/sheet",1:3,".xml") %in% arq))
unlink(xlsx)
cat("Conferência concluída. Totais, filtros, modelos e exportação validados.\n")
