library(shiny)
library(bslib)
options(shiny.maxRequestSize=200*1024^2, shiny.sanitize.errors=TRUE)
source("R/base.R", encoding="UTF-8", local=TRUE)
source("R/relatorio.R", encoding="UTF-8", local=TRUE)

usuario <- Sys.getenv("OLIST_USUARIO")
hash <- Sys.getenv("OLIST_HASH")
if (xor(nzchar(usuario),nzchar(hash))) stop("Configure OLIST_USUARIO e OLIST_HASH juntos.")
login <- nzchar(hash)
# Uma integração por processo. Arquivos de outra sessão nunca alteram a cópia inicial.
base_inicial <- local({
  inicial <- NULL
  function() {
    if (is.null(inicial)) inicial <<- preparar()
    inicial
  }
})
ui <- bslib::page_fluid(
  title="Olist BI · Análises interativas", lang="pt-BR", theme=bs_theme(version=5),
  tags$head(
    tags$link(rel="stylesheet",href="lib/leaflet.css"),
    tags$link(rel="stylesheet",href="estilo.css"),
    tags$script(src="lib/plotly.js"),tags$script(src="lib/leaflet.js"),
    tags$script(src="lib/fflate.js"),tags$script(src="lib/xlsx.js"),
    tags$script(src="recursos.js"),tags$script(src="painel.js")
  ),
  HTML(paste(readLines("R/corpo.html", encoding="UTF-8"), collapse="\n")),
  tags$div(style="display:none",downloadLink("excel_servidor","Excel detalhado"))
)

server <- function(input,output,session) {
  autorizado <- reactiveVal(!login)
  base <- reactiveVal(NULL)
  versao <- 0L
  tentativas <- 0L
  proxima <- Sys.time()
  enviar <- function(obj) {
    req(isolate(autorizado()))
    base(obj)
    versao <<- versao+1L
    url <- session$registerDataObj("painel",obj$bin,function(data,req) {
      if (!isolate(autorizado())) return(shiny::httpResponse(403L,content=""))
      shiny::httpResponse(200L, "application/octet-stream", data,
                          headers=list("Cache-Control"="private, no-store"))
    })
    session$sendCustomMessage("fonteOlist",list(url=unname(url),login=login,versao=versao))
  }
  abrir <- function() {
    tryCatch(enviar(base_inicial()),error=function(e) {
      message(conditionMessage(e))
      showNotification("Falha ao integrar a base inicial. Confira os CSVs e a janela do R.",type="error",duration=NULL)
    })
  }
  session$onFlushed(function() {
    if (login) {
      showModal(modalDialog(
        title="Acesso ao Olist BI",
        textInput("nome","Usuário",width="100%"),
        passwordInput("senha","Senha",width="100%"),
        footer=actionButton("entrar","Entrar",class="btn-primary"),
        size="s",easyClose=FALSE
      ))
    } else abrir()
  }, once=TRUE)
  observeEvent(input$entrar,{
    req(login,!autorizado(),input$senha,input$nome)
    if(Sys.time() < proxima) {
      showNotification("Aguarde alguns segundos antes de tentar novamente.",type="warning")
      return()
    }
    valido <- tryCatch(sodium::password_verify(hash,input$senha),error=function(e) FALSE)
    updateTextInput(session,"senha",value="")
    if (!isTRUE(valido) || !identical(input$nome,usuario)) {
      tentativas <<- tentativas + 1L
      proxima <<- Sys.time()+min(30,2^min(5,tentativas))
      showNotification("Usuário ou senha inválidos.",type="error")
    } else {
      autorizado(TRUE)
      removeModal()
      abrir()
    }
  })
  observeEvent(input$sair,{
    req(login,autorizado())
    autorizado(FALSE)
    base(NULL)
    session$sendCustomMessage("sairOlist",list(sair=TRUE))
  })

  # O navegador comunica um vetor de inclusão na mesma ordem da tabela de pedidos.
  selecao <- reactive({
    req(autorizado(),base(),input$recorte)
    req(identical(as.integer(input$recorte$versao),versao))
    m <- as.integer(base64enc::base64decode(input$recorte$dados))
    req(length(m)==nrow(base()$p),all(m %in% 0:1))
    m==1L
  })
  observe({
    inc <- selecao()
    b <- base()
    session$sendCustomMessage("resumoR",list(
      pedidos=sum(inc),itens=sum(inc[b$i$idx+1L]),pagamentos=sum(inc[b$f$idx+1L])))
  })
  output$excel_servidor <- downloadHandler(
    filename=function() paste0("Olist_detalhado_",Sys.Date(),".xlsx"),
    contentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    content=function(file) {
      inc <- selecao()
      req(any(inc),autorizado())
      relatorio(base(),inc,file)
    }
  )
  outputOptions(output,"excel_servidor",suspendWhenHidden=FALSE)

  observeEvent(input$trocar,{
    req(autorizado())
    showModal(modalDialog(
      title="Trocar base de dados",
      p("Selecione os nove arquivos no mesmo formato da Olist. A troca só vale para esta sessão e reinicia os filtros."),
      fileInput("bases","Arquivos CSV",multiple=TRUE,accept=".csv",width="100%",
                buttonLabel="Selecionar",placeholder="Nenhum arquivo selecionado"),
      tags$details(tags$summary("Ver os nomes esperados"),tags$ul(lapply(unname(arquivos),tags$li))),
      footer=tagList(actionButton("original","Restaurar base inicial"),
                     modalButton("Cancelar"),actionButton("usar","Aplicar",class="btn-primary")),
      easyClose=TRUE
    ))
  })
  observeEvent(input$original,{
    req(autorizado())
    removeModal()
    abrir()
  },ignoreInit=TRUE)
  observeEvent(input$usar,{
    req(autorizado())
    dados <- input$bases
    if(is.null(dados) || nrow(dados)!=length(arquivos) || !setequal(dados$name,unname(arquivos))) {
      showNotification("Selecione exatamente os nove CSVs indicados na lista.",type="warning")
      return()
    }
    caminhos <- setNames(dados$datapath[match(arquivos,dados$name)],names(arquivos))
    removeModal()
    tryCatch({
      withProgress(message="Conferindo as tabelas e recalculando os modelos", value=0.25,{
        nova <- preparar(caminhos=caminhos)
        incProgress(0.65)
        enviar(nova)
      })
    },error=function(e) {
      message(conditionMessage(e))
      showNotification("A base anterior foi mantida. Confira as colunas e os identificadores nos nove CSVs.",type="error",duration=10)
    })
  },ignoreInit=TRUE)
}
shinyApp(ui,server)
