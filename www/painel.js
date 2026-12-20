"use strict";
(() => {
const $=id=>document.getElementById(id), all=s=>Array.from(document.querySelectorAll(s));
const e=x=>String(x??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]));
const icon=(name,n=18)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[name]||''}</svg>`;
const br=[0,1,2,3].map(n=>new Intl.NumberFormat('pt-BR',{minimumFractionDigits:n,maximumFractionDigits:n}));
const fmt=(x,n=0)=>x==null||!Number.isFinite(+x)?'—':br[n].format(x);
const money=x=>x==null||!Number.isFinite(x)?'—':'R$ '+fmt(x/100,2);
const pct=(x,d=1)=>x==null||!Number.isFinite(x)?'—':fmt(x*100,d)+'%';
const cash=x=>Math.abs(x)>=1e8?'R$ '+fmt(x/1e8,2)+' mi':Math.abs(x)>=1e6?'R$ '+fmt(x/1e5,1)+' mil':money(x);
const som=(a,fn)=>a.reduce((s,x)=>s+(fn(x)??0),0);
const media=(a,fn)=>{let n=0,s=0;for(const x of a){let v=fn(x);if(v!=null&&Number.isFinite(v)){n++;s+=v}}return n?s/n:null};
const unicos=(a,f)=>[...new Set(a.map(f))].filter(x=>x!=null);
const ordem=(a,b)=>String(a).localeCompare(String(b),'pt-BR');
const capital=s=>String(s||'—').toLocaleLowerCase('pt-BR').replace(/(^|\s)(\p{L})/gu,(_,a,b)=>a+b.toUpperCase());
const simples=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const idCurto=id=>id?String(id).slice(0,9)+'…':'—';
const meses='jan fev mar abr mai jun jul ago set out nov dez'.split(' ');
const iso=d=>d==null?'':new Date(d*86400000).toISOString().slice(0,10);
const dt=d=>d==null?'—':iso(d).split('-').reverse().join('/');
const mes=m=>m?meses[+m.slice(5,7)-1]+'/'+m.slice(2,4):'—';
const dia=d=>dt(d).slice(0,5);
const classeNota=x=>x==null?'Sem nota':x<=2?'Até 2':x<4?'Acima de 2 e abaixo de 4':'4 a 5';
const faixa=d=>d==null?'Sem data':d<=0?'No prazo':d<=3?'1 a 3 dias':d<=7?'4 a 7 dias':d<=14?'8 a 14 dias':'15 dias ou mais';
const parc=n=>!n?'Sem informação':n===1?'À vista':n<=3?'2 a 3x':n<=6?'4 a 6x':n<=12?'7 a 12x':'13x ou mais';
const pages=[['Visão executiva','layout-dashboard'],['Gestão financeira','wallet'],['Conciliação financeira','scan-search'],['Análise comercial','shopping-bag'],['Inteligência logística','truck'],['Análise de clientes','users-round'],['Análise geográfica','map'],['Inteligência preditiva','chart-no-axes-combined']];
const dims={uf:'Destino',cidade:'Cidade',inicio:'De',fim:'Até',mes:'Mês',dia:'Dia',status:'Status',cat:'Categoria',sku:'Produto',vendedor:'Vendedor',origem:'Origem',rota:'Rota',tempo:'Prazo',faixa:'Desvio',nota:'Avaliação',canal:'Pagamento',parcelas:'Parcelas',conc:'Conciliação',seg:'Segmento',cliente:'Cliente',risco:'Risco de atraso',insatisfacao:'Risco de nota baixa',saldo:'Diferença',semana:'Semana',abc:'Curva ABC',repeticao:'Compras'};
const dep={uf:['cidade','rota'],cat:['sku'],mes:['dia'],canal:['parcelas'],tempo:['faixa'],seg:['cliente'],origem:['rota']};
const ocor=(x,lim)=>x.pago==null?'Sem pagamento':x.total==null?'Sem itens':!x.dif?'Valores iguais':Math.abs(x.dif)>lim?'Acima do limite':'Até o limite';
const online=!document.getElementById('dados-locais');
const prev=(m,uf,org,pr,it,v,f,p)=>{
  if(!m||!uf||!org||pr==null||pr<=0||!it||v==null||p==null||f==null)return null;
  const c=m.coef,z=c.constante+c.promessa*Math.log1p(pr)+c.quantidade*Math.log1p(it)+c.produtos*Math.log1p(v/100)+c.frete*Math.log1p(f/100)+c.peso*Math.log1p(p)+c.fora*(uf!==org)+c.sudeste*['RJ','SP','MG','ES'].includes(uf)+c.sp*(uf==='SP')+c.rio*(uf==='RJ')+c.loja_sp*(org==='SP')+c.norte*['AM','AC','AP','RR','RO','TO','PA'].includes(uf)+c.sul*['PR','SC','RS'].includes(uf);
  return 1/(1+Math.exp(-z));
};
const band=(m,x)=>m&&x!=null?'Grupo '+(1+m.cortes.filter(c=>x>c).length):'Sem estimativa';
let versao=0,resumoR=null,orders=[],D,listaMes,listaUf,listaCat,meios,listaStatus,origens,tempoZero,panes=[],grids={},plots=[],mapa,toastTimer,token=0;
let F,pg,op,pilha=[],subset=[],clientes=[],clienteMap,tableMode,consulta='',pageNo=0,sorter,compact=false;
let navMobile=()=>matchMedia('(max-width: 900px)').matches;
const padrao=()=>({indicador:'Valor',rank:'Categorias',comercial:'Categorias',criterio:'Valor',limite:100,min:25,dias:90,map:'Pedidos',modelo:'Atraso',prev:'Valor',uni:'Semana',rota:'Atrasos',ano:''});
function processar(b){
 D=b;
 orders=b.pedidos.map(([id,date,cliente,uf,city,status,promised,entrega,envio,aprov,nota,km,hora,origem,peso,resposta],j)=>{
 const desvio=entrega==null||promised==null?null:entrega-promised, tempo=desvio==null?'Sem data':desvio>0?'Atrasado':'No prazo';
 return {id,j,date,cliente,uf,cidade:capital(city),status,promised,entrega,envio,aprov,nota,km,hora,origem,peso,resposta,
 desvio,tempo,faixa:faixa(desvio),prazo:entrega==null?null:entrega-date,rota:(origem||'—')+' → '+uf,mes:iso(date).slice(0,7),itens:[],pag:[],v:0,f:0,pago:null};
 });
 for(const [idx,pi,si,v,f,lim] of b.itens){
   const a=orders[idx], [sku,cat,peso,fotos,en]=b.produtos[pi],[vendedor,org,cidade]=b.lojas[si];
   a.itens.push({sku,cat,vendedor,org,cidade,peso,fotos,en,v,f,lim});a.v+=v;a.f+=f;
 }
 for(const [idx,canal,n,v] of b.pagamentos){
   const a=orders[idx];a.pag.push({canal,n,v,parcelas:parc(n)});a.pago=(a.pago??0)+v;
 }
 for(const a of orders){
   a.total=a.itens.length?a.v+a.f:null;a.dif=a.total==null||a.pago==null?null:a.pago-a.total;
   a.saldo=a.dif==null?'Sem comparação':a.dif>0?'Pago a mais':a.dif<0?'Pago a menos':'Sem diferença';
   a.meio=unicos(a.pag,x=>x.canal).join(' + ')||'Sem pagamento';
   const estimar=m=>prev(m,a.uf,a.origem,a.promised-a.date,a.itens.length,a.v,a.f,a.peso);
   a.pa=estimar(D.modelos.atraso);a.pn=estimar(D.modelos.nota);
   a.risco=band(D.modelos.atraso,a.pa);a.insatisfacao=band(D.modelos.nota,a.pn);
 }
 listaMes=unicos(orders,x=>x.mes).sort();listaUf=unicos(orders,x=>x.uf).sort();listaStatus=unicos(orders,x=>x.status).sort(ordem);
 listaCat=unicos(b.produtos,x=>x[1]).sort(ordem);meios=unicos(b.pagamentos,x=>x[1]).sort(ordem);origens=unicos(b.lojas,x=>x[1]).sort();
 tempoZero=orders[orders.length-1].date;
 D.itens=D.pagamentos=D.pedidos=null;
 F={status:listaStatus.includes('Entregue')?'Entregue':''};op=padrao();pg=0;pilha=[];zerarTabela();
 $('aguarde').hidden=true;$('shell').hidden=false;render('top');
}
function agrupar(a,get,valor=()=>1){
 const m=new Map();
 for(const x of a){const k=get(x);if(k==null)continue;let g=m.get(k);if(!g){g={k,n:0,v:0};m.set(k,g)}g.n++;g.v+=valor(x)??0}
 return [...m.values()];
}
function grupos(a,get){const m=new Map();for(const x of a){const k=get(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x)}return m}
const rank=(a,v='v')=>a.sort((x,y)=>y[v]-x[v]||ordem(x.k,y.k));
let abcSet=null,abcChave='',abcReferencia=[];
const dimensaoComercial=()=>({Categorias:'cat',Produtos:'sku',Vendedores:'vendedor'})[op.comercial];
const noTeste=(x,atraso)=>x.status==='Entregue'&&x.entrega!=null&&x.date>=Date.UTC(2018,3,1)/86400000&&x.date<Date.UTC(2018,7,1)/86400000&&(atraso||x.nota!=null&&x.resposta!=null);
const itemValido=i=>(!abcSet||abcSet.has(i[abcChave]))&&(!F.cat||i.cat===F.cat)&&(!F.sku||i.sku===F.sku)&&(!F.vendedor||i.vendedor===F.vendedor);
const pagValido=i=>(!F.canal||i.canal===F.canal)&&(!F.parcelas||i.parcelas===F.parcelas);
function baseValida(a){
 for(const k of ['status','uf','cidade','mes','tempo','faixa','origem','rota','saldo','risco','insatisfacao'])if(F[k]&&a[k]!==F[k])return false;
 if(F.inicio&&a.mes<F.inicio||F.fim&&a.mes>F.fim||F.dia&&a.date!==+F.dia||F.semana&&(a.date<+F.semana||a.date>=+F.semana+7))return false;
 if((F.risco&&!noTeste(a,true))||(F.insatisfacao&&!noTeste(a,false)))return false;
 if(F.nota&&classeNota(a.nota)!==F.nota)return false;
 if(F.conc&&(F.conc==='Pendências'?a.dif===0:F.conc==='Divergências'?a.dif==null||a.dif===0:ocor(a,op.limite)!==F.conc))return false;
 if((F.cat||F.sku||F.vendedor)&&!a.itens.some(itemValido))return false;
 if((F.canal||F.parcelas)&&!a.pag.some(pagValido))return false;
 return true;
}
function filtrar(){
 abcSet=null;abcChave='';abcReferencia=[];let a=orders.filter(baseValida);
 if (F.abc){
    const [ch,cl]=F.abc.split(':');abcChave=ch;abcReferencia=abc(a,ch);
    abcSet=new Set(abcReferencia.filter(t=>t.cl===cl).map(t=>t.k));a=a.filter(x=>x.itens.some(itemValido));
 }
 clientes=[];clienteMap=new Map();
 if(pg===5||F.seg||F.repeticao||F.cliente){
  const fim=F.dia?+F.dia:F.mes||F.fim?Date.parse((F.mes||F.fim)+'-01')/86400000:tempoZero;
  const d=new Date(fim*86400000);
  const ref=F.dia?fim:F.semana?Math.min(tempoZero,+F.semana+6):Math.min(tempoZero,Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)/86400000);
  for(const x of a){
    let c=clienteMap.get(x.cliente);
    if(!c){c={k:x.cliente,n:0,v:0,primeira:x.date,ultima:x.date};clienteMap.set(c.k,c)}
    c.n++;c.v+=x.total??0;c.ultima=x.date;
  }
  const todos=[...clienteMap.values()],valores=todos.map(c=>c.v).sort((x,y)=>x-y);
  const lim=valores[Math.floor((valores.length-1)*.75)]??0;
  for(const c of todos){
    c.rec=ref-c.ultima;c.rep=c.n>=4?'4 ou mais':String(c.n);
    c.seg=c.n>1?(c.rec<=op.dias?'Recorrentes recentes':'Recorrentes antigos'):(c.rec>op.dias?'Compra única antiga':c.v>=lim?'Compra única de alto valor':'Compra única recente');
    if((!F.seg||c.seg===F.seg)&&(!F.repeticao||c.rep===F.repeticao||F.repeticao==='2+'&&c.n>1)&&(!F.cliente||c.k===F.cliente))clientes.push(c);
  }
  if(F.seg||F.repeticao||F.cliente){const ids=new Set(clientes.map(c=>c.k));a=a.filter(x=>ids.has(x.cliente))}
 }
 subset=a;
 if(online&&window.Shiny){
  const b=new Uint8Array(orders.length);
  for(const x of a)b[x.j]=1;
  resumoR=null; Shiny.setInputValue('recorte',{versao,dados:btoa(fflate.strFromU8(b,true))},{priority:'event'});
 }
}
function abc(arr,key){
 const g=new Map();let total=0;
 for(const x of arr)for(const it of x.itens){
  if(!itemValido(it))continue;
  const k=it[key];if(!g.has(k))g.set(k,{k,n:0,v:0,pedidos:0,f:0,ultimo:-1});
  const t=g.get(k);t.n++;t.v+=it.v;t.f+=it.f;total+=it.v;if(x.j!==t.ultimo)t.pedidos++;t.ultimo=x.j;
 }
 const out=rank([...g.values()]);let acc=0;
 for(const t of out){t.cl=acc<.8?'A':acc<.95?'B':'C';t.part=t.v/(total||1);acc+=t.part;t.acum=acc}
 return out;
}
function snapshot(){return JSON.stringify({F,pg,op,tableMode,consulta,pageNo,sorter,y:window.scrollY})}
function lembrar(){pilha.push(snapshot());if(pilha.length>75)pilha.shift()}
function zerarTabela(){consulta='';pageNo=0;tableMode='';sorter=null}
function voltar(){if(!pilha.length)return;const estado=JSON.parse(pilha.pop());({F,pg,op,tableMode,consulta,pageNo,sorter}=estado);fechar();render('top',estado.y??0)}
function agir(fn,onde='top'){lembrar();fechar();fn();zerarTabela();render(onde)}
function navegar(i){agir(()=>{pg=i});if(navMobile())toggleMenu(false)}
function selecionar(k,v,p=null){agir(()=>{
  v=String(v); if(F[k]===v)v='';
  if(!v)delete F[k];else F[k]=v;
  for(const child of dep[k]||[])delete F[child];
  if(k==='mes')delete F.semana;
  if(k==='semana'){delete F.mes;delete F.dia}
  if(k==='cat'||k==='sku'||k==='vendedor')delete F.abc;
  if(k==='cat'&&v&&(pg===3||p===3))op.comercial='Produtos';
  if(k==='sku'&&v)op.comercial='Vendedores';
  if(k==='vendedor'&&v)op.comercial='Produtos';
  if(k==='repeticao'&&v==='2+')delete F.seg;
  if(k==='inicio'||k==='fim'){delete F.mes;delete F.dia;delete F.semana}
  if(k==='status'&&v!=='Entregue'){delete F.tempo;delete F.faixa}
  if(p!==null)pg=p;
 })}
function reset(){agir(()=>{F={status:listaStatus.includes('Entregue')?'Entregue':''};op=padrao()})}
function label(k,v){
 if(['inicio','fim','mes'].includes(k))return mes(v);
 if(['vendedor','cliente','sku'].includes(k))return idCurto(v);
 if(k==='dia'||k==='semana')return dt(+v);
 if(k==='abc'){const [ch,cl]=v.split(':');return dims[ch]+' · '+cl}
 if(k==='risco'||k==='insatisfacao')return v+' · teste';
 return v;
}
function pill(k,v){return `<button class="chip" data-f="${k}" data-v="${e(v)}" title="Remover filtro · ${e(v)}">${e(dims[k])}<b>${e(label(k,v))}</b>${icon('x',13)}</button>`}
const opts=(values,active,format=x=>x)=>values.map(v=>`<option value="${e(v)}" ${String(v)===String(active)?'selected':''}>${e(format(v))}</option>`).join('');
const select=(k,t,values,format=x=>x)=>`<label class="field"><span>${e(t)}</span><select data-select="${k}" aria-label="${e(t)}">${opts(['',...values],F[k]||'',x=>x?format(x):'Todos')}</select></label>`;
const action=(act,t,ic,css='btn-o')=>`<button class="${css}" data-act="${act}" title="${e(t)}" aria-label="${e(t)}">${icon(ic)}<span>${e(t)}</span></button>`;
const seg=(key,options)=>`<div class="seg-o">${options.map(x=>`<button data-op="${key}" data-v="${e(x)}" aria-pressed="${op[key]===x}">${e(x)}</button>`).join('')}</div>`;
function lateral(){
 $('rail').innerHTML=`<div class="brand-o"><div class="o-logo"><i></i><i></i><i></i></div><div class="brand-text">olist<span> BI</span></div><button class="mobile-x" data-act="menu" aria-label="Fechar menu">${icon('x')}</button></div>
 <div class="rail-cap">Explorar</div><nav>${pages.map(([p,ic],j)=>`${j===4?'<div class="rail-cap sep">Operação e dados</div>':''}<button data-page="${j}" class="${j===pg?'ativo':''}" title="${p}" aria-label="${p}" ${j===pg?'aria-current="page"':''}>${icon(ic,19)}<span>${p}</span></button>`).join('')}</nav>
 <div class="spacer"></div>
 <div class="rail-bottom">${$('olist-app').classList.contains('login-ativo')?action('logout','Sair','log-out','side-action'):''}${online?action('importar','Trocar base','upload','side-action'):''}${action('guia','Guia de análise','book-open','side-action')}<div class="db-card">${icon('database',18)}<div><b>${fmt(orders.length)} pedidos</b><small>${online?'R · Shiny':'Web · Local'} &nbsp; / &nbsp; ${D.modelos.atraso?'Modelos em R':'Base selecionada'}</small></div></div></div>`;
}
function filtros(){
 const badges=Object.entries(F).filter(([k,v])=>v&&!(k==='status'&&v==='Entregue')).map(([k,v])=>pill(k,v)).join('');
 $('filtros').innerHTML=`<div class="impresso">Status · ${e(F.status||'Todos')} &nbsp; | &nbsp; Base completa · ${dt(orders[0].date)} a ${dt(tempoZero)} &nbsp; | &nbsp; Olist BI</div><div class="filterbox">${select('inicio','De',listaMes,mes)}${select('fim','Até',listaMes,mes)}${select('uf','Destino',listaUf,x=>x+' · '+(UFS[x]?.nome||x))}${select('cat','Categoria',listaCat)}${select('status','Status',listaStatus)}
 ${action('mais','Filtros','sliders-horizontal') }</div>
 <div class="trail"><button data-act="voltar" class="back" ${pilha.length?'':'disabled'}>${icon('arrow-left',15)} Voltar</button>
 ${badges||`<span class="dim">Clique nos gráficos e nas linhas para detalhar.</span>`}
 <button class="reset" data-act="limpar">${icon('rotate-ccw',14)} Limpar filtros</button></div>`;
}

// Animações locais. O conteúdo numérico e os destinos de clique já são os finais.
const raiz=document.documentElement;
const reduzir=matchMedia('(prefers-reduced-motion: reduce)');
const imprimindo=matchMedia('print');
const curva='cubic-bezier(.2,.79,.22,1)';
let semMov=false, paginaExibida=null, anteriorMapa=null;
try{semMov=localStorage.getItem('olistMovimento')==='nao'}catch{}
const suave=()=>!reduzir.matches&&!imprimindo.matches&&!semMov&&!document.hidden;
const animacoes=new Set();
function encerrarAnimacoes(){
 retirarQuadro();
 for(const a of animacoes)a.cancel();
 animacoes.clear();
}
function preferenciaMov(){
 raiz.toggleAttribute('data-sem-mov',semMov||reduzir.matches);
 if(!suave())encerrarAnimacoes();
 const el=$('usar-movimento');
 if(el){el.checked=suave();el.disabled=reduzir.matches}
 const msg=$('recado-mov');
 if(msg)msg.textContent=reduzir.matches?'O dispositivo está configurado para reduzir o movimento.':'Aplica-se às páginas, aos gráficos e aos detalhes dos pedidos.';
}
function ativarMovimento(){
 preferenciaMov();
 if(reduzir.addEventListener)reduzir.addEventListener('change',preferenciaMov);
 else reduzir.addListener?.(preferenciaMov);
 window.addEventListener('beforeprint',encerrarAnimacoes);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)encerrarAnimacoes()});
}
function mover(el,inicio,fim,tempo=255,atraso=0){
 if(!el||!suave()||!el.animate)return;
 const a=el.animate([inicio,fim],{duration:tempo,delay:atraso,fill:'backwards',easing:curva});
 animacoes.add(a);
 a.onfinish=a.oncancel=()=>animacoes.delete(a);
}
function surgir(el,y=7,tempo=255,atraso=0,opacidade=.25,x=0){
 mover(el,{opacity:opacidade,transform:'translate('+x+'px,'+y+'px)'},{opacity:1,transform:'translate(0,0)'},tempo,atraso);
}
function posicoesAtivas(){
 const r=new Map();
 for(const el of all('#rail nav .ativo,.seg-o [aria-pressed="true"]')){
   const id=el.dataset.op||(el.dataset.tab?'lista':'menu');
   const rect=el.getBoundingClientRect(),pai=el.parentElement.getBoundingClientRect();
   r.set(id,{x:rect.x-pai.x+rect.width/2,y:rect.y-pai.y,w:rect.width});
 }
 return r;
}
function deslizarSelecao(antes){
 if(!antes||!suave())return;
 const atuais=posicoesAtivas();
 for(const el of all('#rail nav .ativo,.seg-o [aria-pressed="true"]')){
   const id=el.dataset.op||(el.dataset.tab?'lista':'menu');
   const a=antes.get(id),b=atuais.get(id);
   if(!a||!b||b.w===0||a.x===b.x&&a.y===b.y&&a.w===b.w)continue;
   if(id!=='menu'&&Math.abs(a.y-b.y)>3)continue;
   el.style.setProperty('--mov-x',(a.x-b.x)+'px');el.style.setProperty('--mov-y',(a.y-b.y)+'px');
   el.style.setProperty('--mov-s',a.w/b.w);
   el.classList.add('mov-foco');
 }
}
function estadoVisual(){
 const barras=new Map(),fichas=new Map();
 for(const el of all('.bars-o .bar-o')){
   const id=(el.dataset.f||'parc')+'|'+el.dataset.v;
   barras.set(id,parseFloat(el.querySelector('.track-o i').style.width));
 }
 for(const el of all('.trail .chip'))fichas.set(el.dataset.f,el.dataset.v);
 return {barras,fichas,ativos:posicoesAtivas(),total:document.querySelector('.count-o')?.textContent,
  indicadores:all('.kpi').map(el=>el.textContent),graficos:all('.plot').map(el=>el.__assinatura)};
}
function animarTela(antes,trocaPagina,volta,tema){
 if(!suave())return;
 if(tema){
   mover(document.querySelector('[data-act=tema] svg'),{transform:'rotate(-55deg) scale(.76)'},{transform:'rotate(0deg) scale(1)'},345);
   return;
 }
 const sentido=volta?-1:1;
 if(trocaPagina){
   surgir($('cabeca').firstElementChild,sentido*9,280,quadro?78:0,.04);
   surgir(document.querySelector('.crumbs b'),0,225,0,.1);
   all('.kpi').forEach((el,i)=>surgir(el,sentido*11,320,(quadro?88:20)+i*14,.05));
   all('#conteudo > :not(.kpis),#registros').forEach((el,i)=>surgir(el,sentido*12,345,Math.min(104+22*i,155),.065));
 }else{
   all('.kpi').forEach((el,i)=>{
     if(el.textContent===antes.indicadores[i])return;
     surgir(el.querySelector('strong'),6,260,i*13,.14);
     surgir(el.querySelector('small'),3,245,i*13,.25);
   });
   const qtd=document.querySelector('.count-o');
   if(qtd.textContent!==antes.total)surgir(qtd,4,220,0,.35);
   all('#conteudo .ln b,.insight span,.bar-o .btop b,#conteudo .blank').forEach(el=>surgir(el,3,205,0,.36));
   all('#conteudo .t-o tbody,#registros .t-o tbody').forEach(el=>surgir(el,5,235,0,.32));
 }
 deslizarSelecao(antes.ativos);
 for(const el of all('.trail .chip')){
   if(antes.fichas.get(el.dataset.f)!==el.dataset.v)surgir(el,5,218,0,.1);
 }
 for(const grupo of all('.bars-o')){
   [...grupo.querySelectorAll('.bar-o')].forEach((el,i)=>{
     const barra=el.querySelector('.track-o i'),largura=parseFloat(barra.style.width);
     const velha=trocaPagina?null:antes.barras.get((el.dataset.f||'parc')+'|'+el.dataset.v);
     if(!largura||velha===largura)return;
     const base=velha==null ? .04 : Math.min(velha/largura,100/largura);
     mover(barra,{transform:'scaleX('+base+')'},{transform:'scaleX(1)'},trocaPagina?475:345,Math.min(i*14,85)+(trocaPagina?70:0));
   });
 }
 const versaoTela=token;
 plots.forEach((el,i)=>{
   if(!trocaPagina&&antes.graficos[i]===el.__assinatura)return;
   // Só as séries são animadas. Os eixos e as zonas de clique continuam estáveis.
   const aparecer=()=>{
     if(token!==versaoTela||!el.isConnected||!suave())return;
     for(const linha of el.querySelectorAll('.scatterlayer')){
       if(trocaPagina)mover(linha,{clipPath:'inset(0 100% 0 0)',opacity:.35},{clipPath:'inset(0 0% 0 0)',opacity:1},530,65);
       else surgir(linha,5,295,0,.18);
     }
     for(const barra of el.querySelectorAll('.barlayer')){
       barra.style.transformBox='fill-box';barra.style.transformOrigin='center bottom';
       mover(barra,{clipPath:trocaPagina?'inset(98% 0 0 0)':'inset(20% 0 0 0)',opacity:.32},{clipPath:'inset(0% 0 0 0)',opacity:1},trocaPagina?455:275,trocaPagina?65:0);
     }
   };
   if(el.querySelector('.scatterlayer,.barlayer'))aparecer();else requestAnimationFrame(aparecer);
 });
}

// O quadro anterior é só visual. Fica fora da árvore interativa e desaparece
// sem esperar pelo próximo clique. O Shadow DOM isola IDs do mapa e dos gráficos.
let estiloQuadro=null,quadro=null;
function retirarQuadro(){
 if(!quadro)return;
 quadro.remove();
 quadro=null;
}
function camadaAnterior(){
 if(!Element.prototype.attachShadow||!Element.prototype.animate)return null;
 const principal=$('miolo').getBoundingClientRect(),topo=$('barra').getBoundingClientRect().bottom;
 const tela=document.createElement('div');
 tela.className='o-anterior';
 tela.setAttribute('aria-hidden','true');
 tela.inert=true;
 Object.assign(tela.style,{top:topo+'px',left:principal.left+'px',width:principal.width+'px'});
 const cores=getComputedStyle(raiz);
 for(const nome of ['ink','sub','line','bg','box','wash','tint','blue','teal','aqua','mint','violet','warning','amber','warm','shadow'])
   tela.style.setProperty('--'+nome,cores.getPropertyValue('--'+nome));
 const sombra=tela.attachShadow({mode:'closed'});
 if(!estiloQuadro){
   const css=[];
   for(const folha of document.styleSheets){
     try{
       for(const regra of folha.cssRules){
         const txt=regra.cssText;
         if(regra.type!==5&&!txt.includes('@import')&&!txt.includes('data:font/'))css.push(txt);
       }
     }catch{}
   }
   css.push('*{pointer-events:none!important;transition:none!important;animation:none!important}.hoverlayer,.leaflet-tooltip-pane{display:none!important}');
   if(window.CSSStyleSheet?.prototype.replaceSync&&'adoptedStyleSheets' in sombra){
     estiloQuadro=new CSSStyleSheet();
     estiloQuadro.replaceSync(css.join('\n'));
   }else estiloQuadro=css.join('\n');
 }
 if(typeof estiloQuadro==='string'){
    const st=document.createElement('style');st.textContent=estiloQuadro;sombra.append(st);
 }else sombra.adoptedStyleSheets=[estiloQuadro];
 const dentro=document.createElement('div');
 dentro.id='olist-app';
 dentro.style.position='relative';
 dentro.style.top=($('folha').getBoundingClientRect().top-topo)+'px';
 const copia=$('folha').cloneNode(true);
 dentro.append(copia);sombra.append(dentro);
 const originais=all('#folha .scroll-x');
 document.body.append(tela);
 copia.querySelectorAll('.scroll-x').forEach((el,i)=>{if(originais[i]?.scrollLeft)el.scrollLeft=originais[i].scrollLeft});
 return tela;
}
function render(onde='',retornoY=null){
 const anterior=paginaExibida,trocaPagina=anterior!==pg;
 const tema=onde==='tema',volta=retornoY!==null;
 const y=window.scrollY;
 const yFinal=volta?retornoY:onde==='top'&&(trocaPagina||y>480&&pg!==6||!subset.length)?0:y;
 encerrarAnimacoes();
 const antes=suave()?estadoVisual():null;
 if(antes&&anterior!==null&&(tema||trocaPagina||Math.abs(yFinal-y)>120)){
   try{quadro=camadaAnterior()}catch{retirarQuadro()}
 }
 if(tema){
   raiz.dataset.tema=raiz.dataset.tema==='escuro'?'claro':'escuro';
   try{localStorage.setItem('olistTema',raiz.dataset.tema)}catch{}
 }
 anteriorMapa=mapa&&anterior===6&&pg===6?{centro:mapa.getCenter(),zoom:mapa.getZoom(),estado:mapa.__estado}:null;
 desenhar(onde,yFinal);
 paginaExibida=pg;
 if(quadro){
   const q=quadro;
   const a=q.animate([{opacity:1},{opacity:0}],{duration:tema?285:145,easing:tema?'ease-in-out':'ease-out',fill:'forwards'});
   a.onfinish=a.oncancel=()=>{q.remove();if(q===quadro)quadro=null};
 }
 if(antes)animarTela(antes,trocaPagina,volta,tema);
}

function navegarPara(el){el?.scrollIntoView({behavior:suave()?'smooth':'instant',block:'start'})}
function animarLista(el,sentido=0){
 if(el&&suave())surgir(el.querySelector('tbody'),sentido?0:4,230,0,.2,sentido*13);
}


function desenhar(onde,saveY){
  token++;
  if(mapa){mapa.stop();mapa.remove();mapa=null}
  for(const p of plots){
    // A limpeza aguarda o cálculo assíncrono das margens do gráfico anterior.
    if(p.__montagem)p.__montagem.then(()=>Plotly.purge(p));
    else Plotly.purge(p);
  }
  plots=[];panes=[];grids={};filtrar();lateral();filtros();
  const h=pages[pg][0];
  $('barra').innerHTML=`${action('menu','Alternar menu',compact?'panel-left-open':'panel-left-close','ico btn-menu')}<div class="crumbs">Olist &nbsp; / &nbsp; <b>${h}</b></div><span class="grow"></span>${action('tema','Alternar tema',document.documentElement.dataset.tema==='escuro'?'sun':'moon','ico') }${action('guia','Como explorar','circle-help','ico')}<div class="vline"></div>${action('exportar','Exportar','download','btn-o forte')}`;
  $('cabeca').innerHTML=`<div><h1>${h}</h1><p>${['Acompanhe o desempenho e abra um período ou destino para investigar.','Explore as formas de pagamento e confira os valores por pedido.','Compare produtos e frete com os pagamentos registrados.','Navegue das categorias aos produtos, vendedores e pedidos.','Localize atrasos e compare o prazo com as avaliações recebidas.','Explore o histórico de compra, a frequência e o gasto por cliente.','Selecione um estado no mapa e depois uma cidade para ver os pedidos.','Teste cenários com os modelos históricos treinados em R.'][pg]}</p></div><button class="count-o" data-act="verLista" title="Ir para a lista completa deste recorte" aria-live="polite" ${subset.length?'':'disabled'}><span></span>${fmt(subset.length)} ${subset.length===1?'pedido':'pedidos'}${icon('arrow-down',13)}</button>`;
  $('conteudo').innerHTML=!subset.length?`<div class="panel blank">${icon('search',30)}<h2>Nenhum pedido neste recorte</h2><p>${F.inicio>F.fim?'A data inicial é posterior à final.':'Remova um dos filtros acima ou volte à seleção anterior.'}</p>${action('limpar','Limpar filtros','rotate-ccw')}</div>`:[executiva,financeiro,conciliacao,comercial,logistica,rfm,geo,predicao][pg]();
  $('rodape').innerHTML=`<span>Olist · ${dt(orders[0].date)} a ${dt(tempoZero)} · Dados por data de compra</span><button data-act="guia">Critérios e fontes</button>`;
  registros();
  for(const f of panes)f();
  if(onde==='lista')navegarPara($('registros'));else window.scrollTo({left:0,top:subset.length?saveY:0,behavior:'instant'});
}


const layout=(l,r,w='')=>`<div class="pair-o ${w}">${l}${r}</div>`;
function card(title,sub,contents,extra='',cls=''){
 return `<section class="panel ${cls}"><div class="cap"><div><h2>${e(title)}</h2><p>${e(sub)}</p></div>${extra}</div>${contents}</section>`;
}
function kpis(...items){
 return `<div class="kpis">${items.map(([title,val,desc,ic,key])=>`<button class="kpi" data-kpi="${key}" title="Detalhar · ${e(title)}"><div class="k-top"><span class="k-ic">${icon(ic,17)}</span>${e(title)}${icon('arrow-up-right',15)}</div><strong>${e(val)}</strong><small>${e(desc)}</small></button>`).join('')}</div>`;
}
const lines=rows=>`<div class="lines">${rows.map(([l,v,action])=>`<${action?'button '+action:'div'} class="ln"><span>${e(l)}</span><b>${e(v)}${action?icon('chevron-right',15):''}</b></${action?'button':'div'}>`).join('')}</div>`;
const filt=(k,v,p=null)=>`data-f="${k}" data-v="${e(v)}" ${p!=null?'data-tela="'+p+'"':''}`;
const insight=(msg,dest,t='Explorar')=>`<div class="insight">${icon('activity',19)}<span>${e(msg)}</span>${dest?`<button ${dest}>${e(t)} ${icon('arrow-right',15)}</button>`:''}</div>`;
function bars(rows,k,fmtV=cash,display=x=>x,color='',p=null){
 if(!rows.length)return '<p class="mut">Sem registros compatíveis.</p>';
 const peak=Math.max(...rows.map(x=>x.v),1e-6);
 return `<div class="bars-o ${color}">${rows.map(r=>`<button class="bar-o" ${r.action||filt(k,r.k,p)} title="${e(display(r.k))} · ${e(fmtV(r.v))}"><span class="btop"><span>${e(display(r.k))}</span><b>${e(fmtV(r.v))}</b></span><span class="track-o"><i style="width:${Math.max(0,r.v/peak*100)}%"></i></span></button>`).join('')}</div>`;
}
const labelRank=(k,v)=>['sku','vendedor'].includes(k)?idCurto(v):v;
const color=n=>getComputedStyle(document.documentElement).getPropertyValue('--'+n).trim();
function pl(serie,config={}){
 const {key,bar=false,format=money,height=262}=config;
 if(!serie[0]?.rows.length)return '<p class="mut">Sem dados neste recorte.</p>';
 const el='graf'+panes.length;
 const tkn=token;
 panes.push(()=>{
   const node=$(el);if(!node)return;plots.push(node);
   const m=serie[0].rows.length,cols=[color('blue'),color('mint'),color('violet')];
   const data=serie.map(({name,rows},i)=>{
    const tipo=(bar||m===1)?'bar':'scatter';
    const a={x:rows.map((r,j)=>j),y:rows.map(r=>r.v),type:tipo,name,customdata:rows.map(r=>[r.label||String(r.k),format(r.v)]),marker:{color:cols[i]},hovertemplate:'%{customdata[0]}<br>'+name+' · <b>%{customdata[1]}</b><extra></extra>'};
    if(tipo==='scatter')Object.assign(a,{mode:'lines+markers',line:{color:cols[i],width:2.8},marker:{size:m>32?4:6,color:cols[i],line:{color:color('box'),width:1}},fill:serie.length===1?'tozeroy':'none',fillcolor:'rgba(48,105,231,.10)'});
    return a;
   });
   const width=node.clientWidth,nt=Math.min(Math.max(3,Math.floor(width/77)),m);
   const ticks=Array.from({length:nt},(_,j)=>Math.round(j*(m-1)/Math.max(1,nt-1)));
   const mx=Math.max(...serie.flatMap(s=>s.rows.map(r=>r.v??0)),0);
   const unit=mx>0?Math.pow(10,Math.floor(Math.log10(mx/4))):1;
   const step=([1,1.25,1.5,2,2.5,3,4,5,6,8,10].find(x=>x*unit*4>=mx)||10)*unit;
   const ys=[0,1,2,3,4].map(x=>x*step);
   const displayY=config.axis||format;
   const view={margin:{l:6,r:24,t:serie.length>1?38:15,b:30},height,autosize:true,hovermode:'closest',hoverdistance:28,
    paper_bgcolor:'rgba(0,0,0,0)',plot_bgcolor:'rgba(0,0,0,0)',bargap:.26,showlegend:serie.length>1,
    legend:{orientation:'h',y:1.16,x:0,yanchor:'top',font:{size:11}},font:{family:'InterLocal,Arial',size:11,color:color('sub')},
    xaxis:{tickmode:'array',tickvals:ticks,ticktext:ticks.map(j=>serie[0].rows[j].label),tickangle:0,fixedrange:true,automargin:true,showgrid:false,zeroline:false},
    yaxis:{range:[0,4.1*step],tickmode:'array',tickvals:ys,ticktext:ys.map(v=>v===0?'0':displayY(v)),automargin:true,gridcolor:color('line'),fixedrange:true,zeroline:false},
    hoverlabel:{bgcolor:color('ink'),font:{color:color('box')},bordercolor:color('ink')}};
   node.__assinatura=JSON.stringify(serie.map(g=>[g.name,g.rows.map(r=>[r.k,r.v])]));
   node.__montagem=Plotly.newPlot(node,data,view,{displayModeBar:false,scrollZoom:false,responsive:true,displaylogo:false}).then(()=>{
    if(tkn!==token)return;
    node.on('plotly_click',ev=>{const r=serie[0].rows[ev.points[0].pointNumber];if(r)setTimeout(()=>{if(tkn===token)selecionar(key,r.k,config.to??null)},0)});
   });
 });
 return `<div id="${el}" class="plot" style="height:${height}px" role="group" aria-label="${e(serie[0].name)}"></div>`;
}
const porDia=()=>!!(F.mes||F.dia||F.semana||(F.inicio&&F.inicio===F.fim));
function tendencia(a){
 const diaria=porDia(),key=diaria?'date':'mes';
 const met=op.indicador;
 const groups=[...grupos(a,x=>x[key])].sort((a,b)=>a[0]>b[0]?1:-1);
 const rows=groups.map(([k,g])=>({k,label:diaria?dia(k):mes(k),v:met==='Valor'?som(g,x=>x.v):met==='Pedidos'?g.length:media(g,x=>x.total)}));
 const m=met==='Pedidos'?x=>fmt(x):money;
 const top=rank([...rows].filter(t=>t.v!=null))[0];
 if(!top)return card('Evolução das compras','Não há pedidos com itens para calcular o ticket.','',seg('indicador',['Valor','Pedidos','Ticket']));
 return card(diaria?'Compras por dia':'Evolução mensal',met==='Valor'?'Valor dos produtos, sem frete':met==='Ticket'?'Ticket com frete':'Pedidos registrados',
 pl([{name:met,rows}],{key:diaria?'dia':'mes',bar:met==='Pedidos',format:m,axis:met==='Pedidos'?x=>fmt(x):cash})+
 `<div class="foot-chart"><span><i></i> Pico em <b>${top.label}</b> · ${m(top.v)}</span><span>Selecione um ponto</span></div>`,seg('indicador',['Valor','Pedidos','Ticket']));
}
function destinos(a){
 const k=F.uf?'cidade':'uf';
 const g=rank(agrupar(a,x=>x[k],x=>x.v)).slice(0,6);
 return card(F.uf?'Cidades de '+F.uf:'Vendas por estado','Selecione um destino para detalhar',bars(g,k,cash,v=>F.uf?v:UFS[v]?.nome||v,'teal'),`<button class="icobox" data-page="6" title="Abrir mapa">${icon('map')}</button>`);
}
function dadosResumo(a){
 return {v:som(a,x=>x.v),f:som(a,x=>x.f),total:som(a,x=>x.total),pago:som(a,x=>x.pago),ticket:media(a,x=>x.total),itens:som(a,x=>x.itens.length),n:a.length,comData:som(a,x=>+(x.desvio!=null)),late:som(a,x=>+(x.desvio>0)),nota:media(a,x=>x.nota),prazo:media(a,x=>x.prazo)};
}
function executiva(){
 const a=subset,r=dadosResumo(a),c=unicos(a,x=>x.cliente).length;
 const b=a.filter(x=>x.desvio>0),ontime=media(a.filter(x=>x.tempo==='No prazo'),x=>x.nota),late=media(b,x=>x.nota);
 const manter=new Set(a);const situ=rank(agrupar(orders.filter(x=>{const s=F.status;F.status='';const ok=baseValida(x);F.status=s;return ok&&(!F.cliente||x.cliente===F.cliente)&&(!F.seg&&!F.repeticao&&!F.abc||manter.has(x))}),x=>x.status));
 const cat=abc(a,'cat').slice(0,6);
 return kpis(['Produtos',cash(r.v),fmt(r.itens)+' itens vendidos','shopping-bag','comercial'],['Pedidos',fmt(a.length),fmt(c)+' clientes distintos','package','lista'],['Ticket médio',money(r.ticket),'Inclui o frete','wallet','financeiro'],['No prazo',pct(1-r.late/r.comData,2),fmt(r.late)+' em atraso','truck','atrasos'])+
 layout(tendencia(a),destinos(a),'large')+
 (late!=null&&ontime!=null?insight('As entregas no prazo receberam nota média '+fmt(ontime,2)+' de 5. Nos pedidos atrasados, a média foi '+fmt(late,2)+'.',filt('tempo','Atrasado',4),'Ver atrasos'):'')+
 layout(card('Categorias líderes','Clique para abrir os produtos da categoria',bars(cat,'cat',cash,v=>v,'',3)),card('Situação dos pedidos','Compare os status e selecione um para filtrar',lines(situ.map(x=>[x.k,fmt(x.v),filt('status',x.k)])))) ;
}
function financeiro(){
 const a=subset,s=dadosResumo(a),pag=a.flatMap(x=>x.pag.filter(pagValido)),total=som(pag,x=>x.v),credit=pag.filter(x=>x.canal==='Cartão de crédito');
 const tipos=rank(agrupar(pag,x=>x.canal,x=>x.v));
 const parcelas=rank(agrupar(credit,x=>x.parcelas,x=>x.v));
 const diaria=porDia();
 const freq=[...grupos(a,x=>diaria?x.date:x.mes)].map(([k,g])=>({k,label:diaria?dia(k):mes(k),tot:som(g,x=>x.total),v:som(g,x=>x.v),f:som(g,x=>x.f)}));
 const comp=pl([{name:'Produtos',rows:freq},{name:'Frete',rows:freq.map(g=>({...g,v:g.f}))}],{key:diaria?'dia':'mes',format:money,axis:cash,bar:true});
 const compativel=a.filter(x=>x.dif!=null),dif=som(compativel,x=>x.dif);
 return kpis(['Produtos',cash(s.v),money(s.v),'package','comercial'],['Frete',cash(s.f),pct(s.f/s.total)+' do valor bruto','truck','logistica'],['Com frete',cash(s.total),money(s.total),'wallet','lista'],['Pagamentos',cash(s.pago),fmt(a.length-compativel.length)+' sem comparação','credit-card','conciliacao'])+
 layout(card('Composição das vendas',diaria?'Produtos e frete por dia da compra':'Produtos e frete por mês da compra',comp),card('Meios de pagamento','Valor registrado por modalidade',bars(tipos,'canal',cash,v=>v,'teal')+`<p class="mut">Pagamentos selecionados · ${money(total)}</p>`),'large')+
 layout(card('Parcelas no crédito','Clique na faixa de parcelas para ver os pedidos',bars(parcelas,'parcelas',cash,v=>v,'purple').replaceAll('data-f="parcelas"','data-parc="1"')),card('Conferência de valores','Total dos pedidos que atendem aos filtros',lines([
  ['Frete médio',money(media(a,x=>x.itens.length?x.f:null))],['Ticket médio',money(s.ticket)],['Pagamento acima do total',money(som(a,x=>x.dif>0?x.dif:0)),filt('saldo','Pago a mais',2)],['Pagamento abaixo do total',money(som(a,x=>x.dif<0?-x.dif:0)),filt('saldo','Pago a menos',2)],['Saldo comparável',money(dif),'data-page="2"']
 ])))+insight('Os cartões somam pedidos inteiros. Os gráficos de pagamento somam apenas os registros da modalidade e da faixa selecionadas. Não há dados de custos para calcular lucro.');
}
function conciliacao(){
 const a=subset,rs=agrupar(a,x=>ocor(x,op.limite)),n=k=>rs.find(x=>x.k===k)?.n||0;
 const pend=a.filter(x=>x.dif!==0),dif=a.filter(x=>x.dif!=null&&x.dif!==0),mais=dif.filter(x=>x.dif>0),menos=dif.filter(x=>x.dif<0);
 const salv=F.conc&&F.conc!=='Pendências';
 if(!tableMode)tableMode=salv?'Todos':'Pendências';
 return kpis(['Valores iguais',fmt(n('Valores iguais')),pct(n('Valores iguais')/a.length,2)+' da seleção','circle-check-big','iguais'],['Divergências',fmt(dif.length),fmt(n('Acima do limite'))+' acima do limite','scan-search','acima'],['Sem pagamento',fmt(n('Sem pagamento')),'Sem registro disponível','circle-alert','ausente'],['Diferença absoluta',money(som(dif,x=>Math.abs(x.dif))),fmt(pend.length)+' para conferir','scale','pendentes'])+
 layout(card('Prioridade de conferência','Ajuste o limite e selecione uma ocorrência.',
 `<div class="limiar"><label>Limite em R$ <input aria-label="Limite em reais" type="number" step="0.01" min="0" max="100000" data-param="limite" value="${op.limite/100}"></label><span>Comparação em centavos</span></div>`+
 lines(['Acima do limite','Até o limite','Sem pagamento','Sem itens'].filter(k=>k!=='Sem itens'||n(k)).map(k=>[k,fmt(n(k)),filt('conc',k)]))),
 card('Diferença por sinal','Pagamento menos o valor dos itens e o frete',lines([['Pago a mais · '+fmt(mais.length),money(som(mais,x=>x.dif)),filt('saldo','Pago a mais')],['Pago a menos · '+fmt(menos.length),money(-som(menos,x=>x.dif)),filt('saldo','Pago a menos')],['Saldo líquido',money(som(dif,x=>x.dif))],['Total sem pagamento',money(som(a.filter(x=>x.pago==null),x=>x.total)),filt('conc','Sem pagamento')]])))+
 insight('Abra uma linha para comparar itens, fretes e cada pagamento registrado no pedido. A diferença não comprova perda nem inadimplência.');
}
function grade(id,cols,rows,limit=8,formatar=r=>r){
 grids[id]={cols,rows,limit,formatar,pg:0};return `<div id="${id}">${desenharGrade(id)}</div>`;
}
function desenharGrade(id){
 const {cols,rows,limit,pg,formatar}=grids[id];
 return `<div class="scroll-x"><table class="t-o"><thead><tr>${cols.map(n=>`<th>${e(n)}</th>`).join('')}<th></th></tr></thead><tbody>${rows.slice(pg*limit,pg*limit+limit).map(formatar).map(r=>`<tr ${r[0]} tabindex="0">${r.slice(1).map(v=>`<td>${e(v)}</td>`).join('')}<td>${icon('chevron-right',15)}</td></tr>`).join('')}</tbody></table></div>${paginador(id,pg,rows.length,limit)}`;
}
function paginador(id,p,n,l){
 return `<div class="pagin"><span>${n?fmt(p*l+1)+'–'+fmt(Math.min(n,(p+1)*l))+' de '+fmt(n):'Nenhum registro'}</span><div><button data-grid="${id}" data-move="-1" aria-label="Página anterior" ${p?'':'disabled'}>${icon('chevron-left',15)}</button><button data-grid="${id}" data-move="1" aria-label="Próxima página" ${(p+1)*l<n?'':'disabled'}>${icon('chevron-right',15)}</button></div></div>`;
}
function comercial(){
 const a=subset,key=dimensaoComercial(),nome=dims[key],emClasse=abcChave===key;
 const g=abc(a,key),s=som(g,x=>x.v),u=som(g,x=>x.n);
 const order=op.criterio==='Valor'?[...g]:rank([...g],'n');
 const groups=agrupar(emClasse?abcReferencia:g,x=>x.cl,x=>x.part);
 if(emClasse)for(const t of g)t.cl=F.abc.split(':')[1];
 const top=order.slice(0,7).map(x=>({...x,v:op.criterio==='Valor'?x.v:x.n}));
 const classe=()=>lines(groups.map(x=>['Classe '+x.k+' · '+fmt(x.n),pct(x.v,2),filt('abc',key+':'+x.k)]));
 return kpis(['Valor dos itens',cash(s),money(s),'shopping-bag','lista'],['Unidades',fmt(u),'Itens no recorte','boxes','produtos'],['Preço médio',money(s/u),'Por unidade','tag','financeiro'],['Classe A',pct(groups[0]?.v,2),fmt(groups[0]?.n||0)+' registros','chart-column','abc'])+
 layout(card('Líderes de vendas','Selecione uma barra para aprofundar.',bars(top,key,op.criterio==='Valor'?cash:x=>fmt(x),v=>labelRank(key,v)),seg('criterio',['Valor','Unidades'])),card('Curva ABC',emClasse?'Participação antes do filtro de classe':'Participação no valor dos itens',`<div class="stack-o">${groups.map(x=>`<i class="abc${x.k}" style="width:${100*x.v}%"></i>`).join('')}</div>`+classe()+`<p class="mut">A classe A reúne os itens até atingir 80% do valor. A classe B completa 95%. A classe C reúne o restante. A ordem sempre usa o valor de venda.</p>`+
 `<p class="mut">O recorte comercial soma os itens selecionados. As outras páginas consideram os pedidos completos que contêm esses itens.</p>`),'large')+
 card('Detalhamento comercial','Categoria → produto → vendedor → pedido',grade('gc',[nome,'ABC','Pedidos','Unidades','Produtos','Frete','Part.','Acum.'],order,8,x=>[filt(key,x.k),labelRank(key,x.k),x.cl,fmt(x.pedidos),fmt(x.n),money(x.v),money(x.f),pct(x.part,2),pct(x.acum,2)]),seg('comercial',['Categorias','Produtos','Vendedores']));
}


function logistica(){
 const a=subset,b=a.filter(t=>t.desvio!=null),at=b.filter(x=>x.desvio>0),no=b.length-at.length;
 const tempos=['No prazo','1 a 3 dias','4 a 7 dias','8 a 14 dias','15 dias ou mais','Sem data'];
 const faixas=agrupar(a,x=>x.faixa).sort((x,y)=>tempos.indexOf(x.k)-tempos.indexOf(y.k));
 const rotas=[...grupos(b,x=>x.rota)].map(([k,g])=>{const s=dadosResumo(g);return {k,...s,taxa:s.late/g.length,km:media(g,x=>x.km)}});
 const min=op.minEscolhido?op.min:Math.min(op.min,Math.max(1,...rotas.map(x=>x.n)));
 const r=rank(rotas.filter(t=>t.n>=min),op.rota==='Atrasos'?'late':op.rota==='Taxa'?'taxa':'n');
 const diaria=porDia();
 const m=[...grupos(b,x=>diaria?x.date:x.mes)].map(([k,g])=>({k,label:diaria?dia(k):mes(k),v:som(g,x=>+(x.desvio>0))/g.length}));
 const av=agrupar(a,x=>classeNota(x.nota));
 return kpis(['Prazo médio',fmt(media(b,x=>x.prazo),1)+' dias','Da compra à entrega','clock-3','lista'],['No prazo',pct(no/b.length,2),fmt(no)+' entregas','package-check','no'],['Atrasos',fmt(at.length),pct(at.length/b.length,2)+' das entregas com data','timer','filtraAtraso'],['Pedidos atrasados',cash(som(at,x=>x.total)),'Valor com frete','wallet','filtraAtraso'])+
 layout(card('Taxa de atraso',(diaria?'Dia':'Mês')+' da compra · apenas entregas com data',pl([{name:'Atrasos',rows:m}],{key:diaria?'dia':'mes',format:x=>pct(x,1)})),card('Dias de atraso','Escolha uma faixa para identificar as rotas',bars(faixas,'faixa',x=>fmt(x),x=>x,'amber')),'large')+
 card('Rotas de entrega','Origem do vendedor → destino do cliente. A distância é estimada em linha reta.',
 `<div class="limiar"><label>Mínimo de entregas <input type="number" min="1" max="100000" value="${min}" data-param="min"></label><span>${fmt(r.length)} rotas</span></div>`+
 grade('gr',['Rota','Entregas','Atrasos','Taxa','Dias','Km médios','Frete médio','Nota'],r.map(t=>[filt('rota',t.k),t.k,fmt(t.n),fmt(t.late),pct(t.taxa,2),fmt(t.prazo,1),fmt(t.km),money(t.f/t.n),fmt(t.nota,2)])),seg('rota',['Atrasos','Taxa','Volume']))+
 layout(card('Prazo e avaliação','Nota média por faixa de atraso',bars(faixas.map(x=>({...x,v:media(a.filter(y=>y.faixa===x.k),y=>y.nota)})).filter(x=>x.v!=null),'faixa',x=>fmt(x,2),x=>x,'teal')),card('Avaliações dos pedidos','Quantidade por nota média',lines(av.map(t=>[t.k,fmt(t.n),filt('nota',t.k)]))));
}
function rfm(){
 const a=subset,c=clientes,rep=c.filter(x=>x.n>1);
 const gr=rank(agrupar(c,x=>x.seg)),freq=agrupar(c,x=>x.rep).sort((a,b)=>ordem(a.k,b.k));
 const top=rank(c.slice());
 return kpis(['Clientes',fmt(c.length),fmt(a.length)+' pedidos','users-round','lista'],['Recompra',pct(rep.length/c.length,2),fmt(rep.length)+' com 2 ou mais pedidos','rotate-ccw','recorrentes'],['Gasto médio',money(media(c,x=>x.v)),'Por cliente, com frete','wallet','financeiro'],['Pedidos por cliente',fmt(a.length/c.length,2),'No período selecionado','package','lista'])+
 layout(card('Segmentos de clientes','Recência, frequência e valor acumulado',bars(gr,'seg',x=>fmt(x),x=>x,'teal')+`<div class="limiar"><label>Compra recente até <select data-param="dias">${opts([30,60,90,120,180,365],op.dias,x=>x+' dias')}</select></label></div>`),card('Frequência de compra','Selecione uma faixa para ver os clientes',lines(freq.map(x=>[x.k+(x.k==='1'?' compra':' compras'),fmt(x.n)+' · '+pct(x.n/c.length,2),filt('repeticao',x.k)]))+`<p class="mut">A recência conta dias desde a última compra até o fim do período. Para as compras únicas recentes, o alto valor começa no percentil 75 de gasto por cliente.</p>`))+
 card('Clientes por gasto','Clique em um cliente para consultar os pedidos dele.',grade('grfm',['ID resumido','Segmento','Pedidos','Última compra','Recência','Gasto','Ticket'],top,8,x=>[filt('cliente',x.k),idCurto(x.k),x.seg,fmt(x.n),dt(x.ultima),fmt(x.rec)+' dias',money(x.v),money(x.v/x.n)]));
}
function geo(){
 const a=subset,uf=F.uf,local=uf?'cidade':'uf',met=op.map;
 function geog(k){
  return [...grupos(a,x=>x[k])].map(([key,g])=>{
   const v=dadosResumo(g);
   const val=met==='Pedidos'?v.n:met==='Vendas'?v.v:met==='Atrasos'?v.late/v.comData:v.f/v.n;
   return {k:key,n:v.n,v:val,total:v.v,frete:v.f/v.n,atrasos:v.late/v.comData,dias:v.prazo,km:media(g,t=>t.km),origem:g[0].uf};
  });
 }
 const ufList=geog('uf'),cList=geog('cidade'),destinos=rank((uf?cList:ufList).filter(t=>Number.isFinite(t.v)));
 const form=met==='Pedidos'?x=>fmt(x):met==='Atrasos'?v=>pct(v,2):cash;
 const disponiveis=a.filter(x=>x.km!=null);
 const ufLookup=new Map(ufList.map(x=>[x.k,x]));
 const max=Math.max(...ufList.map(x=>x.v).filter(Number.isFinite),.01);
 panes.push(()=>{
   const m=L.map('mapa-o',{zoomAnimation:suave(),markerZoomAnimation:suave(),fadeAnimation:suave(),zoomControl:false,attributionControl:false,scrollWheelZoom:false,zoomSnap:.1,zoomDelta:.5,minZoom:2,maxZoom:9});
   mapa=m;L.control.zoom({position:'bottomright'}).addTo(m);
   const features=Object.entries(UFS).map(([sigla,u])=>({type:'Feature',properties:{sigla},geometry:{type:'MultiPolygon',coordinates:u.formas.map(s=>[s])}}));
   let chosen;
   const pal=['#e2eafd','#c6dafe','#9bbffd','#71a1f3','#437ce0','#275bc4','#174398','#0e2f71'];
   const estados=L.geoJSON(features,{style:f=>{const k=f.properties.sigla,x=ufLookup.get(k),v=x?.v;return {fillColor:Number.isFinite(v)?pal[Math.min(7,Math.round(Math.sqrt(v/max)*7))]:'#c6d0dc',fillOpacity:Number.isFinite(v)?1:.35,color:color('box'),weight:k===uf?2:1,opacity:1}},
   onEachFeature:(f,l)=>{
    const k=f.properties.sigla,x=ufLookup.get(k);
    if(k===uf)chosen=l;
    l.bindTooltip(`<b>${e(UFS[k].nome)}</b><br>${met} · ${x?form(x.v):'sem dados'}`,{sticky:true});
    l.on('click',()=>selecionar('uf',k));l.on('mouseover',()=>l.setStyle({weight:2,color:color('mint')}));l.on('mouseout',()=>estados.resetStyle(l));
   }}).addTo(m);
   const limites=(chosen||estados).getBounds();
   const antes=anteriorMapa;
   m.__estado=uf||'';
   if(antes&&antes.estado===m.__estado){
     m.setView(antes.centro,antes.zoom,{animate:false});
   }else if(antes&&suave()){
     m.setView(antes.centro,antes.zoom,{animate:false});
     const zoom=m.getBoundsZoom(limites,false,L.point(28,28));
     const centro=m.unproject(m.project(limites.getNorthWest(),zoom).add(m.project(limites.getSouthEast(),zoom)).divideBy(2),zoom);
     m.flyTo(centro,zoom,{animate:true,duration:.46});
   }else m.fitBounds(limites,{padding:[14,14],animate:false});
   for(const [k,u] of Object.entries(UFS)){
    if(uf&&k!==uf||!uf&&['RJ','ES','SE','AL','RN','PB','DF'].includes(k))continue;
    L.marker([u.ponto[1],u.ponto[0]],{interactive:false,keyboard:false,icon:L.divIcon({className:'label-geo',html:e(k),iconSize:[22,16]})}).addTo(m);
   }
   if(uf){
    const maior=Math.max(...destinos.map(x=>x.v),1);
    for(const x of destinos.slice(0,100).reverse()){
     const p=D.cidades?.[uf+'|'+simples(x.k)];
     if(!p)continue;
     const bol=L.circleMarker([p[0],p[1]],{radius:4+Math.sqrt(x.v/maior)*13,color:'#fff',weight:1,fillColor:'#00b59c',fillOpacity:.89,bubblingMouseEvents:false}).addTo(m);
     bol.bindTooltip(e(x.k)+' · '+form(x.v));bol.on('click',()=>selecionar('cidade',x.k));
    }
   }
 });
 return kpis(['Destinos',fmt(ufList.length),'Estados e DF','map','lista'],['Cidades',fmt(unicos(a,x=>x.uf+x.cidade).length),'Município e UF','map-pin','territorio'],['Distância média',fmt(media(disponiveis,x=>x.km))+' km',fmt(disponiveis.length)+' pedidos localizados','route','logistica'],['Frete médio',money(media(a,x=>x.itens.length?x.f:null)),'Por pedido com itens','truck','financeiro'])+
 layout(card(uf?(UFS[uf]?.nome||uf):'Brasil por estado',uf?'Bolas indicam até 100 cidades com localização.':'Clique em um estado para abrir as cidades.',`<div id="mapa-o"></div><p class="mut">Limites do Natural Earth · Cinza indica ausência de dados. A intensidade usa a raiz quadrada do indicador.</p>`,seg('map',['Pedidos','Vendas','Atrasos','Frete'])),card(uf?'Cidades em destaque':'Destinos em destaque',met+' · clique para aplicar o filtro',bars(destinos.slice(0,9),local,form,x=>uf?x:(UFS[x]?.nome||x),'teal')),'large')+
 card(uf?'Detalhe das cidades':'Detalhe por estado','As distâncias usam os prefixos de CEP de um único vendedor e do cliente.',grade('gt',[uf?'Município':'UF','Pedidos','Produtos','Frete médio','Atrasos','Prazo médio','Km médios'],destinos.map(t=>[filt(local,t.k),t.k,fmt(t.n),money(t.total),money(t.frete),pct(t.atrasos,2),fmt(t.dias,1),fmt(t.km)])));
}
function predicao(){
 const head=`<div class="experimento">${seg('modelo',['Atraso','Nota baixa','Demanda semanal'])}<small>Validação histórica · Brasil</small></div>`;
 const aviso='<div class="panel blank">A nova base não tem dados suficientes nas janelas de treino e validação. As análises descritivas continuam disponíveis.</div>';
 if(op.modelo==='Demanda semanal'){
  const pedido=op.prev==='Pedidos',s=D.modelos.semanas?.[pedido?'pedidos':'valor'];if(!s||!s.length)return head+aviso;
  const f=x=>pedido?fmt(x):cash(x*100);
  const mae=media(s,x=>Math.abs(x[1]-x[2])),ref=media(s,x=>Math.abs(x[1]-x[3]));
  const chart=pl(['Real','Regressão','Média móvel'].map((name,j)=>({name,rows:s.map(x=>({k:x[0],label:dia(x[0]),v:x[j+1]}))})),{key:'semana',height:298,format:f,axis:f});
  return head+card('Projeção de quatro semanas','Cada previsão usa somente o histórico disponível até o corte. Clique em uma semana para consultar os pedidos.',chart,seg('prev',['Valor','Pedidos']))+
   insight('Erro absoluto médio da regressão de '+f(mae)+' e da média móvel de '+f(ref)+'. A '+(ref<mae?'média móvel':'regressão')+' teve menor erro no teste.')+
   card('Conferência semanal','Brasil, todos os status e sem frete. Os filtros acima se aplicam apenas à lista de pedidos desta página.',grade('gt',['Semana','Corte','Observado','Regressão','Média móvel','Erro da regressão'],s.map(x=>[filt('semana',x[0]),dt(x[0]),dt(x[4]),f(x[1]),f(x[2]),f(x[3]),f(Math.abs(x[2]-x[1]))])));
 }
 const atraso=op.modelo==='Atraso',m=D.modelos[atraso?'atraso':'nota'];if(!m)return head+aviso;
 const key=atraso?'risco':'insatisfacao',prob=atraso?'pa':'pn';
 const a=subset.filter(x=>x[prob]!=null&&noTeste(x,atraso));
 const g=[...grupos(a,x=>x[key])].sort((x,y)=>ordem(x[0],y[0]));
 const gr=g.map(([k,rs])=>({k,label:k,v:media(rs,x=>x[prob]),real:media(rs,x=>+(atraso?x.desvio>0:x.nota<=2)),n:rs.length}));
 const sim=`<div class="sim-form"><label>Origem<select id="sorigem">${opts(origens,op.sorigem||'SP')}</select></label><label>Destino<select id="suf">${opts(listaUf,op.suf||F.uf||'RJ')}</select></label>${[['prazo','Prazo em dias',20,1,180],['itens','Quantidade',1,1,50],['valor','Produtos (R$)',150,1,20000],['frete','Frete (R$)',20,0,5000],['peso','Peso (kg)',1,0,200]].map(([k,t,v,min,max])=>`<label>${t}<input type="number" min="${min}" max="${max}" step="${k==='prazo'||k==='itens'?1:.01}" id="s${k}" value="${op['s'+k]??v}"></label>`).join('')}<div id="sim-out" aria-live="polite"></div></div>`;
 panes.push(atualizarSim);
 return head+kpis(['Pedidos de treino',fmt(m.treino),'Até fevereiro de 2018','database','metodo'],['Pedidos de teste',fmt(m.teste),'Abril a julho de 2018','target','metodo'],['Taxa observada',pct(m.real,2),'Teste nacional','activity','metodo'],['Área ROC',fmt(m.auc,3),'0,5 equivale ao acaso','gauge','metodo'])+
 layout(card('Simular um pedido',atraso?'Probabilidade de entrega após o dia prometido':'Probabilidade de nota média de até 2 em 5',sim),
 card('Grupos de risco','Do menor ao maior risco · '+fmt(a.length)+' pedidos do teste neste recorte',gr.length?pl([{name:'Estimado',rows:gr},{name:'Observado',rows:gr.map(x=>({...x,v:x.real}))}],{key,bar:true,format:x=>pct(x,1)}):'<p class="mut">Nenhum pedido do período de teste neste recorte.</p>'))+
 insight('Na validação nacional, a probabilidade média estimada foi de '+pct(m.esperado,2)+' e o resultado observado foi de '+pct(m.real,2)+'. Use a simulação para explorar os dados históricos e confira a diferença entre estimativa e resultado.','data-act="metodo"','Método');
}
function atualizarSim(){
 const s={};let valido=true;
 for(const el of all('.sim-form input,.sim-form select')){
  const v=el.tagName==='INPUT'?Number(el.value):el.value;
  if(!el.checkValidity()||el.value==='')valido=false;
  s[el.id]=v;if(valido)op[el.id]=v;
 }
 const z=prev(op.modelo==='Atraso'?D.modelos.atraso:D.modelos.nota,s.suf,s.sorigem,s.sprazo,s.sitens,s.svalor*100,s.sfrete*100,s.speso);
 $('sim-out').innerHTML=valido?`<small>Risco estimado</small><b>${pct(z,1)}</b>`:'Revise os campos.';
}


let exibidos=[],ultFoco;
const filtroLista=a=>(tableMode!=='Pendências'||a.dif!==0)&&(!consulta||simples([a.id,a.cliente,a.uf,a.cidade,a.meio,...a.itens.map(i=>[i.cat,i.sku,i.vendedor].join(' '))].join(' ')).includes(simples(consulta)));
function registros(){
 const el=$('registros');
 if(!subset.length){exibidos=[];el.innerHTML='';return}
 el.innerHTML=`<section class="panel"><div class="cap"><div><h2>Pedidos do recorte</h2><p>Selecione uma linha para abrir o pedido completo.</p></div><div class="acoes">${pg===2?segTabela():''}${action('excel','Excel','file-spreadsheet') }${action('csv','CSV','download')}</div></div>
 <div class="busca">${icon('search')}<input id="q" value="${e(consulta)}" placeholder="Buscar ID, cidade, categoria, cliente, vendedor ou meio de pagamento" aria-label="Buscar na lista de pedidos"><button data-act="clearq" aria-label="Limpar busca">${icon('x',16)}</button></div>
 <div id="resultados"></div></section>`;
 listar();
}
function segTabela(){return `<div class="seg-o">${['Pendências','Todos'].map(v=>`<button data-tab="${v}" aria-pressed="${tableMode===v}">${v}</button>`).join('')}</div>`}
const colsBase=[['id','Pedido',idCurto],['date','Compra',dt],['uf','UF'],['cidade','Cidade'],['total','Total',money],['meio','Pagamento'],['tempo','Entrega'],['nota','Nota',x=>fmt(x,1)]];
const colsFinanceiro=[['id','Pedido',idCurto],['date','Compra',dt],['uf','UF'],['v','Itens',money],['f','Frete',money],['total','Total',money],['pago','Pago',money],['dif','Diferença',money]];
function listar(){
 const tab=$('resultados');if(!tab)return;
 const cols=pg===1||pg===2?colsFinanceiro:pg===7&&op.modelo!=='Demanda semanal'?[...colsBase.slice(0,5),['tempo','Entrega'],['nota','Nota',x=>fmt(x,1)],[op.modelo==='Atraso'?'pa':'pn','Estimativa',x=>pct(x,1)]]:colsBase;
 exibidos=subset.filter(filtroLista);
 if(sorter){
  const [k,sinal]=sorter;exibidos.sort((a,b)=>a[k]==null?b[k]==null?0:1:b[k]==null?-1:sinal*(typeof a[k]==='string'?ordem(a[k],b[k]):a[k]-b[k]));
 }else if(pg===2)exibidos.sort((a,b)=>(b.dif==null?Infinity:Math.abs(b.dif))-(a.dif==null?Infinity:Math.abs(a.dif)));
 else exibidos.reverse();
 const n=exibidos.length;pageNo=Math.max(0,Math.min(pageNo,Math.ceil(n/12)-1));
 tab.innerHTML=`<p class="impresso">${tableMode==='Pendências'?'Somente pendências · ':''}${consulta?'Busca por “'+e(consulta)+'” · ':''}${fmt(n)} pedidos na lista · página ${pageNo+1} de ${Math.max(1,Math.ceil(n/12))}</p><div class="scroll-x"><table class="t-o"><thead><tr>${cols.map(([k,l])=>`<th><button data-sort="${k}">${l} ${icon(sorter?.[0]===k&&sorter[1]===1?'arrow-up':'arrow-down',12)}</button></th>`).join('')}<th></th></tr></thead><tbody>${exibidos.slice(pageNo*12,pageNo*12+12).map(x=>`<tr tabindex="0" data-ord="${x.j}">${cols.map(([k,l,format])=>`<td>${k==='tempo'?`<span class="tag-o ${x.desvio==null?'neutro':x.desvio>0?'warn':''}">${e(x.tempo)}</span>`:e(format?format(x[k]):x[k])}</td>`).join('')}<td>${icon('chevron-right',16)}</td></tr>`).join('')}</tbody></table></div>${paginador('resultados',pageNo,n,12)}`;
}
function abrir(titulo,sub,html,classe=''){
 const d=$('janela'),seguinte=d.open&&d.classList.contains('drawer')&&classe==='drawer';
 const direcao=document.activeElement?.textContent?.trim()==='Anterior'?-1:1;
 if(!d.open)ultFoco=document.activeElement;
 d.className=classe;
 d.innerHTML=`<div class="modal-top"><div><h2 id="dialog-title">${e(titulo)}</h2><p>${e(sub)}</p></div>${action('fechar','Fechar','x','ico')}</div><div class="modal-corpo">${html}</div>`;
 if(!d.open)d.showModal();
 d.scrollTop=0;
 if(seguinte){
   surgir(d.querySelector('.modal-top p'),0,225,0,.12,8*direcao);
   for(const el of d.querySelectorAll('.modal-corpo > :not(.order-nav)'))surgir(el,0,265,0,.15,15*direcao);
   const bt=d.querySelectorAll('.order-nav button');
   const foco=bt[direcao===1?1:0];(foco?.disabled?bt[direcao===1?0:1]:foco)?.focus({preventScroll:true});
 }
}
function fechar(){if($('janela').open)$('janela').close();if(navMobile())toggleMenu(false)}
function pedido(j){
 const x=orders[j],tempo=x.desvio==null?'Sem data':x.desvio>0?x.desvio+' dias de atraso':x.desvio===0?'No dia previsto':(-x.desvio)+' dias antes';
 const ranks=exibidos.indexOf(x);
 const cron=[['Compra',x.date],['Aprovação',x.aprov],['Envio',x.envio],['Entrega',x.entrega],['Avaliação',x.resposta]];
 abrir('Detalhes do pedido',x.id,`<div class="order-nav"><b>${e(x.status)}</b><div>${[[ranks-1,'chevron-left','Anterior'],[ranks+1,'chevron-right','Próximo']].map(([k,ic,txt])=>`<button class="btn-o" data-ord="${exibidos[k]?.j??''}" ${ranks<0||!exibidos[k]?'disabled':''}>${icon(ic,15)}${txt}</button>`).join('')}</div></div>
 <div class="txt-resumo"><div><small>Total com frete</small><b>${money(x.total)}</b></div><div><small>Pagamento</small><b>${money(x.pago)}</b></div><div><small>Diferença</small><b>${money(x.dif)}</b></div></div>
 <h3>Do pedido à entrega</h3><div class="caminho">${cron.map(([k,d])=>`<div class="${d==null?'none':''}"><i></i><span>${k}</span><b>${dt(d)}</b></div>`).join('')}</div>
 ${lines([['Previsão de entrega',dt(x.promised)],['Resultado',tempo],['Nota do pedido',x.nota!=null?fmt(x.nota,2)+' / 5':'Sem nota'],['Destino',x.cidade+' / '+x.uf,filt('uf',x.uf,6)],['Rota',x.rota,x.origem?filt('rota',x.rota,4):''],['Distância em linha reta',x.km!=null?fmt(x.km,1)+' km':'Sem estimativa']])}
 <h3>Itens · ${fmt(x.itens.length)}</h3>${x.itens.map((i,k)=>`<div class="item-det"><strong>${k+1}. ${e(i.cat)}</strong><small>Produto · ${e(i.sku)}</small><small>Vendedor · ${e(i.vendedor)}</small><p>${e(capital(i.cidade))} / ${e(i.org)} · ${fmt(i.peso)} g · limite para envio em ${dt(i.lim)}</p>
 <b>${money(i.v)} + ${money(i.f)} de frete</b>
 <div class="acoes"><button class="btn-o" ${filt('sku',i.sku,3)}>Ver produto</button><button class="btn-o" ${filt('vendedor',i.vendedor,3)}>Ver vendedor</button></div></div>`).join('')||'<p>Não há itens para este pedido.</p>'}
 <h3>Pagamentos e conciliação</h3>${lines([...x.pag.map(p=>[p.canal+(p.n?' · '+p.n+'x':''),money(p.v),filt('canal',p.canal,1)]),['Produtos',money(x.itens.length?x.v:null)],['Frete',money(x.itens.length?x.f:null)],['Conferência',ocor(x,op.limite)]])}
 <h3>Cliente</h3><p class="id-all">${e(x.cliente)}</p><button class="btn-o forte" data-history-client="${x.j}">${icon('users-round')} Ver histórico completo do cliente</button>
 <p class="mut">O histórico abre todos os pedidos do cliente na base. Use Voltar para restaurar seu recorte.</p>`,'drawer');
}
function guia(){
 abrir('Como explorar o painel','Os filtros acompanham você entre as páginas.',`<div class="guia-lista">
 <h3>Experimente três caminhos</h3>
 <button data-demo="geo"><b>Onde estão os atrasos?</b><span>Abra o mapa do Rio de Janeiro, clique numa cidade e depois em um pedido.</span>${icon('arrow-right')}</button>
 <button data-demo="com"><b>Quais produtos lideram as vendas?</b><span>Abra Beleza e saúde, escolha um produto e depois um vendedor.</span>${icon('arrow-right')}</button>
 <button data-demo="rec"><b>Que valores precisam de revisão?</b><span>Explore as diferenças acima de R$ 1 e abra o detalhe de um pedido.</span>${icon('arrow-right')}</button></div>
 <label class="mov-opcao"><span>Transições suaves<small id="recado-mov"></small></span><input id="usar-movimento" type="checkbox" role="switch" aria-label="Transições suaves"></label>
 <h3>Filtros e navegação</h3><p>Selecione um ponto, barra, linha ou região para aplicar o filtro. O botão Voltar recupera cada etapa. Clique na contagem verde para ir à lista completa dos pedidos selecionados. Clique no × de um filtro para removê-lo. Limpar filtros retorna aos pedidos entregues. Em telas pequenas, o menu fica no canto superior esquerdo.</p>
 <h3>Como os números são calculados</h3>
 <p>Os períodos usam a data da compra. Os anos de 2016 e 2018 são parciais. Os gráficos omitem períodos sem pedidos no recorte. Produtos excluem frete. O ticket divide itens e frete pelo número de pedidos com itens. O total registrado de pagamentos inclui todos os meios, sem multiplicação pelas parcelas. Ausência de pagamento no arquivo não comprova inadimplência.</p>
 <p>Filtros de categoria, produto, vendedor ou pagamento localizam pedidos que contêm a seleção. Nas páginas gerais, o total considera o pedido completo. No comercial, conta só o valor dos itens selecionados. Em financeiro, os gráficos por meio e parcela mostram as transações correspondentes.</p>
 <p>A entrega está em atraso quando o dia do recebimento supera o dia prometido. Cada nota é a média das avaliações de um único pedido. Rotas usam a UF de cadastro dos vendedores. Distâncias são estimativas por prefixo de CEP para pedidos de um vendedor.</p>
 <p>A base analítica adapta as nove tabelas do <a href="https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce" target="_blank" rel="noopener noreferrer" style="color:var(--blue)">Brazilian E-Commerce Public Dataset by Olist</a> sob <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer" style="color:var(--blue)">CC BY-NC-SA 4.0</a>. Os dados foram integrados por pedido e os comentários em texto livre foram omitidos. Mapa do Natural Earth, Admin 1, escala 1 para 50 milhões. O aplicativo processa os dados em R e usa gráficos locais Plotly e Leaflet.</p>
 <p>${online?'No Shiny, a troca de base afeta só a sessão atual.':'Esta cópia utiliza dados incorporados. Para carregar outra base, use o projeto R e Shiny.'}</p>`);
 preferenciaMov();
}
function metodo(){abrir('Validação dos modelos','Simulação exploratória com dados históricos.',`<h3>Risco na compra</h3><p>Regressões logísticas em R usam prazo prometido, itens, valor, frete, peso e indicadores de localização. Os modelos consideram entregas com atributos completos. O segundo risco indica nota média de até 2 em 5.</p><p>O treino usa compras até fevereiro de 2018, com resultado conhecido antes de abril. A validação usa compras de abril a julho de 2018. Os cinco grupos seguem os quintis de risco do teste nacional. O grupo 5 reúne as maiores estimativas. As probabilidades podem superestimar o observado.</p>
 <h3>Como ler os gráficos</h3><p>Selecione um grupo para ver os pedidos de validação daquela faixa. As estimativas da tabela também podem ser consultadas fora da janela de teste ao remover o filtro. A área sob a curva ROC mede a capacidade de ordenar casos. O valor 0,5 corresponde à classificação aleatória e 1 à separação perfeita.</p>
 <h3>Previsão semanal</h3><p>A regressão Ridge usa indicadores das últimas oito semanas. Cada corte estima quatro semanas de demanda futura e compara o erro com a média das quatro anteriores. O teste histórico usa 16 semanas e todos os status da base nacional. A previsão não é uma estimativa para o ano atual.</p>`)}
function mais(){
 const campos=[['cidade','Cidade de destino',unicos(orders.filter(x=>!F.uf||x.uf===F.uf),x=>x.cidade).sort(ordem)],['origem','Origem',unicos(orders,x=>x.origem).sort()],['canal','Forma de pagamento',meios],['tempo','Prazo',['No prazo','Atrasado','Sem data']],['nota','Nota média',['Até 2','Acima de 2 e abaixo de 4','4 a 5','Sem nota']],['conc','Conciliação',['Pendências','Divergências','Acima do limite','Até o limite','Valores iguais','Sem pagamento','Sem itens']]];
 abrir('Filtros adicionais','Combine critérios para reduzir o recorte.',`<div class="extra-filters">${campos.map(([k,t,vs])=>select(k,t,vs).replace('data-select','data-extra')).join('')}</div><button class="btn-o forte entire" data-act="apply">Aplicar filtros</button>`)
}
function info(txt){$('mensagem').textContent=txt;$('mensagem').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('mensagem').hidden=true,4300)}
function contagensR(){return resumoR?fmt(resumoR.pedidos)+' pedidos, '+fmt(resumoR.itens)+' itens e '+fmt(resumoR.pagamentos)+' pagamentos.':'Conferindo totais no servidor…'}
function exportar(){
 abrir('Exportar análise',fmt(exibidos.length)+' pedidos na lista atual.',`<div class="guia-lista">
 <button data-act="excel"><b>Excel · pedidos</b><span>Planilha com valores, datas, rotas, cliente e avaliação.</span>${icon('file-spreadsheet')}</button>
 <button data-act="csv"><b>CSV para Excel</b><span>Lista completa dos pedidos após a busca, com vírgula decimal.</span>${icon('download')}</button>
 <button data-act="pdf"><b>Salvar em PDF</b><span>Use a opção Salvar como PDF do navegador. Inclui a página e as linhas visíveis.</span>${icon('printer')}</button>
 ${online?`<button data-act="rExcel"><b>Excel detalhado pelo R</b><span><span id="resumo-r">${contagensR()}</span> Três abas com o recorte completo, sem a busca da tabela.</span>${icon('layers-3')}</button>`:''}</div>`);
}
function baixar(tipo){
 fechar();if(!exibidos.length){info('Não há linhas para exportar.');return}
 info('Preparando '+fmt(exibidos.length)+' pedidos…');
 const list=exibidos,limite=op.limite;
 setTimeout(()=>{
 try{
 const head=['Pedido','Compra','Cliente','Status','UF','Cidade','Itens','Produtos (R$)','Frete (R$)','Total (R$)','Pago (R$)','Diferença (R$)','Conciliação','Meios','Origem','Previsão','Entrega','Prazo (dias)','Atraso (dias)','Nota'];
 const R=v=>v==null?null:v/100;
 const row=a=>[a.id,dt(a.date),a.cliente,a.status,a.uf,a.cidade,a.itens.length,R(a.itens.length?a.v:null),R(a.itens.length?a.f:null),R(a.total),R(a.pago),R(a.dif),ocor(a,limite),a.meio,a.origem,dt(a.promised),dt(a.entrega),a.prazo,a.desvio==null?null:Math.max(0,a.desvio),a.nota==null?null:Math.round(a.nota*100)/100];
 if(tipo==='excel'){
   const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet([head],{dense:true});
   for(let j=0;j<list.length;j+=2000)XLSX.utils.sheet_add_aoa(ws,list.slice(j,j+2000).map(row),{origin:-1});
   ws['!cols']=head.map((h,j)=>({wch:j===0||j===2?36:[5,12,13].includes(j)?24:16}));
   ws['!autofilter']={ref:'A1:T'+(list.length+1)};XLSX.utils.book_append_sheet(wb,ws,'Pedidos');
   XLSX.writeFile(wb,'Olist_pedidos.xlsx',{compression:true});
 }else{
   const enc=v=>{if(v==null)return '';if(typeof v==='number')return String(v).replace('.',',');let w=String(v);if(/^\s*[=+\-@]/.test(w))w="'"+w;return '"'+w.replaceAll('"','""')+'"'};
   const part=['\ufeff'+head.join(';')+'\r\n'];for(let j=0;j<list.length;j+=5000)part.push(list.slice(j,j+5000).map(x=>row(x).map(enc).join(';')).join('\r\n')+'\r\n');
   const url=URL.createObjectURL(new Blob(part,{type:'text/csv;charset=utf-8;'})),link=document.createElement('a');link.href=url;link.download='Olist_pedidos.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
 }
 info('Exportação preparada.');
 }catch(err){console.error(err);info('Falha na exportação. Reduza o recorte ou use CSV.')}
 },90);
}
function toggleMenu(open){
 if(navMobile()){
  const v=open??!$('shell').classList.contains('mostra');$('shell').classList.toggle('mostra',v);$('cortina').hidden=!v;
 }else{
  compact=!compact;$('shell').classList.toggle('compact',compact);
  setTimeout(()=>{plots.forEach(p=>Plotly.Plots.resize(p));if(mapa)mapa.invalidateSize({animate:false})},suave()?255:0)
 }
}
function kpi(k){
 const navs={comercial:3,financeiro:1,conciliacao:2,logistica:4};
 if(k in navs)return navegar(navs[k]);
 const ff={filtraAtraso:['tempo','Atrasado'],atrasos:['tempo','No prazo',4],no:['tempo','No prazo'],iguais:['conc','Valores iguais'],acima:['conc','Divergências'],ausente:['conc','Sem pagamento'],pendentes:['conc','Pendências'],recorrentes:['repeticao','2+']};
 if(ff[k])return selecionar(...ff[k]);
 if(k==='abc')return selecionar('abc',dimensaoComercial()+':A');
 if(k==='produtos')return agir(()=>op.comercial='Produtos');
 if(k==='metodo')return metodo();
 if(k==='territorio')return navegarPara($('gt'));
 navegarPara($('registros'));
}
function botoes(k){
 const a={verLista:()=>{if(pg===2)tableMode='Todos';consulta='';pageNo=0;registros();navegarPara($('registros'))},menu:()=>toggleMenu(),tema:()=>render('tema'),
 limpar:reset,voltar,guia,mais,fechar,metodo,exportar,excel:()=>baixar('excel'),csv:()=>baixar('csv'),pdf:()=>{fechar();window.print()},
 clearq:()=>{consulta='';$('q').value='';pageNo=0;listar()},
 apply:()=>agir(()=>{for(const el of all('[data-extra]')){const f=el.dataset.extra;if(F[f]!==el.value)for(const c of dep[f]||[])delete F[c];if(el.value)F[f]=el.value;else delete F[f]}}),
 importar:()=>{fechar();if(online)Shiny.setInputValue('trocar',Date.now(),{priority:'event'})},
 rExcel:()=>{if(!subset.length)return info('Não há linhas para exportar.');fechar();$('excel_servidor').click(); info('O R está preparando as três abas do relatório.')},
 logout:()=>{Shiny.setInputValue('sair',Date.now(),{priority:'event'})}};
 a[k]?.();
}
function wire(){
 $('olist-app').addEventListener('click',ev=>{
   if(ev.target===$('cortina'))return toggleMenu(false);
   const b=ev.target.closest('button,tr[data-ord],tr[data-f]');if(!b||b.disabled)return;
   const z=b.dataset;
   if(z.act)return botoes(z.act);
   if(z.f){
     if(z.f==='risco'||z.f==='insatisfacao'){agir(()=>{if(F[z.f]===z.v)delete F[z.f];else F[z.f]=z.v});return}
     return selecionar(z.f,z.v,z.tela==null?null:+z.tela);
   }
   if(z.parc)return agir(()=>{if(F.parcelas===z.v)delete F.parcelas;else{F.canal='Cartão de crédito';F.parcelas=z.v}});
   if(z.page!=null)return navegar(+z.page);
   if(z.kpi)return kpi(z.kpi);
   if(z.ord!=null)return pedido(+z.ord);
   if(z.historyClient!=null)return agir(()=>{pg=5;F={cliente:orders[+z.historyClient].cliente}});
   if(z.op)return agir(()=>{op[z.op]=z.v},'stay');
   if(z.sort){sorter=[z.sort,sorter?.[0]===z.sort?-sorter[1]:-1];pageNo=0;listar();animarLista($('resultados'));return}
   if(z.tab){const pos=suave()?posicoesAtivas():null;tableMode=z.tab;pageNo=0;registros();deslizarSelecao(pos);animarLista($('resultados'));return}
   if(z.grid){if(z.grid==='resultados'){pageNo+=+z.move;listar()}else{grids[z.grid].pg+=+z.move;$(z.grid).innerHTML=desenharGrade(z.grid)}animarLista($(z.grid),+z.move);return}
   if(z.demo)return agir(()=>{op=padrao();F={status:listaStatus.includes('Entregue')?'Entregue':''};if(z.demo==='geo'){pg=6;F.uf='RJ';F.tempo='Atrasado'}if(z.demo==='com'){pg=3;F.cat='Beleza e saúde';op.comercial='Produtos'}if(z.demo==='rec'){pg=2;F.conc='Acima do limite'}})
 });
 $('olist-app').addEventListener('keydown',ev=>{if(ev.target.matches('tr[tabindex]')&&['Enter',' '].includes(ev.key)){ev.preventDefault();ev.target.click()}});
 $('olist-app').addEventListener('change',ev=>{
  const b=ev.target,k=b.dataset.param;
  if(b.id==='usar-movimento'){
    semMov=!b.checked;try{localStorage.setItem('olistMovimento',semMov?'nao':'sim')}catch{}
    preferenciaMov();return;
  }
  if(b.dataset.select){const f=b.dataset.select;if((F[f]||'')!==b.value)selecionar(f,b.value);return}
  if(k){if(b.value===''||!b.checkValidity()){b.value=k==='limite'?op[k]/100:op[k];return}
  agir(()=>{op[k]=k==='limite'?Math.round(+b.value*100):+b.value;if(k==='dias')delete F.seg;if(k==='min')op.minEscolhido=true},'stay')}
 });
 let espera;
 $('olist-app').addEventListener('input',ev=>{if(ev.target.id==='q'){consulta=ev.target.value.trim();pageNo=0;clearTimeout(espera);const t=token;espera=setTimeout(()=>{if(t===token){listar();animarLista($('resultados'))}},140)}
 if(ev.target.closest('.sim-form'))atualizarSim()});
 $('janela').addEventListener('close',()=>{if(ultFoco?.isConnected)ultFoco.focus({preventScroll:true})});
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&navMobile())toggleMenu(false)});
}
function falha(err){console.error(err);$('aguarde').hidden=false;$('passo').textContent='Não foi possível abrir os dados. Reabra o arquivo completo ou atualize a página.'}
function abrirBase(bytes){try{processar(JSON.parse(fflate.strFromU8(fflate.decompressSync(bytes))))}catch(err){falha(err)}}
function iniciar(){
 try{document.documentElement.dataset.tema=localStorage.getItem('olistTema')||'claro'}catch{}
 ativarMovimento();wire();
 if(!online){setTimeout(()=>abrirBase(fflate.strToU8(atob($('dados-locais').textContent.trim()),true)),30);return}
 Shiny.addCustomMessageHandler('fonteOlist',async msg=>{
  try{
   $('aguarde').hidden=false;$('shell').hidden=true;
   const resp=await fetch(msg.url,{cache:'no-store'});if(!resp.ok)throw new Error('HTTP '+resp.status);
   versao=msg.versao; $('olist-app').classList.toggle('login-ativo',!!msg.login);
   abrirBase(new Uint8Array(await resp.arrayBuffer()));
  }catch(err){falha(err)}
 });
 Shiny.addCustomMessageHandler('resumoR',r=>{resumoR=r;const el=$('resumo-r');if(el)el.textContent=contagensR()});
 Shiny.addCustomMessageHandler('sairOlist',msg=>location.reload());
 $( 'aguarde' ).hidden=false;
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();


