# Inicializador no computador do usuário. Execute na pasta em que está app.R.
if (!file.exists("app.R")) stop("Extraia a pasta completa e abra o iniciador dentro dela.")
if (getRversion() < "4.3.0") stop("Atualize o R antes de continuar.")
deps <- c("shiny","bslib","DBI","duckdb","dplyr","jsonlite","base64enc","parsnip",
          "yardstick","writexl","sodium")
lib <- strsplit(Sys.getenv("R_LIBS_USER"),.Platform$path.sep,fixed=TRUE)[[1L]][1L]
if(!is.na(lib) && nzchar(lib)) {
  lib <- path.expand(lib)
  dir.create(lib,recursive=TRUE,showWarnings=FALSE)
  if(dir.exists(lib)) .libPaths(c(lib,.libPaths()))
}
ausentes <- function() deps[!vapply(deps,requireNamespace,logical(1),quietly=TRUE)]
faltam <- ausentes()
if (length(faltam)) {
  cat("Primeiro uso. Instalando os pacotes do R. Mantenha a internet conectada.\n")
  if (file.access(.libPaths()[1],2L)!=0L) stop("Sem permissão de escrita na biblioteca pessoal do R.")
  options(timeout=max(600,getOption("timeout",60)))
  install.packages(faltam,lib=.libPaths()[1],repos="https://cloud.r-project.org")
  faltam <- ausentes()
  if (length(faltam)) stop("Ainda faltam os pacotes ",paste(faltam,collapse=", "),
                            ". Confira a conexão e as mensagens acima.")
}
cat("Abrindo o painel no navegador. Mantenha esta janela aberta.\n")
cat("A primeira leitura dos dados pode levar alguns instantes. Para encerrar, use Ctrl+C.\n")
shiny::runApp(".",host="127.0.0.1",launch.browser=TRUE)
