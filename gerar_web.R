# Execute com Rscript gerar_web.R para gerar um arquivo independente.
fontes <- c(list.files("dados",pattern="[.]csv([.]gz)?$",full.names=TRUE),"R/base.R","R/modelos.R","R/modelo.sql","R/dicionario.json")
if(!file.exists("cache/olist.bin") || max(file.mtime(fontes)) > file.mtime("cache/olist.bin")) source("compilar.R",encoding="UTF-8")
texto <- function(p) readChar(p,file.info(p)$size,useBytes=TRUE)
ler <- function(p) {
 s <- texto(p)
 Encoding(s)<-"UTF-8"
 s
}
javas <- c('lib/plotly.js','lib/leaflet.js','lib/fflate.js','lib/xlsx.js','recursos.js','painel.js')
js <- vapply(paste0("www/",javas),function(p){
 a <- ler(p)
 a <- gsub("</script","<\\/script",a,fixed=TRUE)
 paste0("<script>",a,"\n</script>")},character(1))
css <- sub("lib/inter.woff2",paste0("data:font/woff2;base64,",base64enc::base64encode("www/lib/inter.woff2")),ler("www/estilo.css"),fixed=TRUE)
avisos <- paste(vapply(list.files("licencas",full.names=TRUE),ler,character(1)),collapse="\n\n")
avisos <- gsub("<","&lt;",gsub("&","&amp;",avisos,fixed=TRUE),fixed=TRUE)
saida <- paste0('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">',
 '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Olist BI · Análises interativas</title><style>',
 ler("www/lib/leaflet.css"),'\n',css,'</style></head><body>',ler('R/corpo.html'),
 '<script id="dados-locais" type="application/octet-stream">',base64enc::base64encode('cache/olist.bin'),
 '</script><div hidden id="licencas">',avisos,'</div>',paste0(js,collapse='\n'),'</body></html>')
dir.create("docs", showWarnings=FALSE)
writeBin(charToRaw(enc2utf8(saida)),"docs/index.html")
