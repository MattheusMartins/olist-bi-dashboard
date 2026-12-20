# Os modelos usam somente variáveis que já existiam na compra.
atributos <- function(p) {
  data.frame(
    promessa = log1p(p$promessa),
    quantidade = log1p(p$itens),
    produtos = log1p(p$produtos / 100),
    frete = log1p(p$frete / 100),
    peso = log1p(p$peso),
    fora = as.integer(p$origem != p$uf),
    sudeste = as.integer(p$uf %in% c("RJ", "SP", "MG", "ES")),
    sp = as.integer(p$uf == "SP"),
    rio = as.integer(p$uf == "RJ"),
    loja_sp = as.integer(p$origem == "SP"),
    norte = as.integer(p$uf %in% c("AM","AC","AP","RR","RO","TO","PA")),
    sul = as.integer(p$uf %in% c("PR","SC","RS"))
  )
}

ajustar <- function(p, alvo) {
  # A amostra é de entregas concluídas. Março separa o treino da validação.
  elegivel <- p$status == "delivered" & !is.na(p$entrega) & p$promessa > 0 &
    !is.na(p$peso) & !is.na(p$origem) & !is.na(p$uf)
  if (alvo == "nota") elegivel <- elegivel & !is.na(p$nota) & !is.na(p$resposta)
  x <- p[which(elegivel), , drop = FALSE]
  y <- if (alvo == "nota") x$nota <= 2 else x$entrega > x$prevista
  tr <- x$compra < as.Date("2018-03-01") & x$entrega < as.Date("2018-04-01")
  if (alvo == "nota") tr <- tr & x$resposta < as.Date("2018-04-01")
  te <- x$compra >= as.Date("2018-04-01") & x$compra < as.Date("2018-08-01")
  if (sum(tr) < 500 || sum(te) < 100 || length(unique(y[tr])) < 2 || length(unique(y[te])) < 2) return(NULL)
  dados <- atributos(x)
  dados$evento <- factor(ifelse(y, "sim", "nao"), levels=c("nao","sim"))
  modelo <- parsnip::logistic_reg() |> parsnip::set_engine("glm")
  treino <- parsnip::fit(modelo, evento ~ ., data=dados[tr,])
  teste <- dados[te,]
  score <- predict(treino, new_data=teste, type="prob")$.pred_sim
  auc <- yardstick::roc_auc_vec(teste$evento, score, event_level="second")
  co <- coef(treino$fit)
  co[is.na(co)] <- 0
  names(co)[1] <- "constante"
  list(coef=as.list(co), treino=sum(tr), teste=sum(te), auc=auc, real=mean(y[te]),
       esperado=mean(score), brier=mean((score-y[te])^2), cortes=unname(quantile(score,seq(.2,.8,.2))))
}

# Avaliação retrospectiva. Cada corte tem quatro horizontes futuros.
projecao <- function(p) {
  inicio <- as.Date("2017-01-02")
  serie <- p |>
    dplyr::filter(compra >= inicio, compra < as.Date("2018-08-27")) |>
    dplyr::mutate(semana=as.integer(compra-inicio)%/%7) |>
    dplyr::group_by(semana) |>
    dplyr::summarise(pedidos=dplyr::n(), valor=sum(produtos,na.rm=TRUE)/100,.groups="drop")
  if (nrow(serie)!=86L) return(NULL)
  prever <- function(v) {
    resultado <- list()
    for (corte in seq(70,82,4)) {
      x <- seq_len(corte)
      features <- function(t) {
        janela <- v[(t-7):t]
        c(tail(janela,4),mean(janela),sd(janela),mean(tail(janela,4))-mean(head(janela,4)))
      }
      linhas <- 8:(corte-4)
      m <- t(vapply(linhas,features,numeric(7)))
      z <- scale(m)
      atual <- (features(corte)-attr(z,"scaled:center")) / attr(z,"scaled:scale")
      if(any(!is.finite(atual))) return(NULL)
      respostas <- t(vapply(linhas,function(k) as.numeric(v[k+1:4]),numeric(4)))
      b <- solve(crossprod(z)+diag(20,ncol(z)),crossprod(z,scale(respostas,scale=FALSE)))
      previsto <- pmax(0,as.numeric(atual %*% b)+colMeans(respostas))
      resultado[[length(resultado)+1L]] <- data.frame(
        semana=as.numeric(inicio)+(corte+0:3)*7,real=v[corte+1:4],modelo=previsto,
        media=mean(v[(corte-3):corte]),corte=as.numeric(inicio)+corte*7-1)
    }
    dplyr::bind_rows(resultado)
  }
  list(valor=prever(serie$valor),pedidos=prever(serie$pedidos))
}
