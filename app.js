const CATS={Mercado:'#5b6cff',Transporte:'#f59e0b',Lazer:'#ec4899',Moradia:'#06b6d4',Saúde:'#ef4444',Contas:'#8b5cf6',Salário:'#12a150',Outros:'#94a3b8'};
const $=id=>document.getElementById(id);
const hoje=()=>new Date().toISOString().slice(0,10);
const brl=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
let dados=JSON.parse(localStorage.dados||'[]'),tipoAtual='saida';

function T(tag,a,h){return '<'+tag+' '+a+'>'+h+'<'+'/'+tag+'>'}
function soma(d,t){return d.filter(x=>x.tipo==t).reduce((s,x)=>s+x.valor,0)}
function guardar(){localStorage.dados=JSON.stringify(dados);render()}

function aba(n){
 document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.id===n));
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.a===n));
}
function abrir(t){
 tipoAtual=t;
 $('stitulo').textContent=t=='saida'?'Novo gasto':'Nova entrada';
 $('cat').value=t=='entrada'?'Salário':'Mercado';
 $('data').value=hoje();
 $('sheet').classList.add('on');
 $('valor').focus();
}
function fechar(){$('sheet').classList.remove('on')}
function add(l){dados.push({id:Date.now()+Math.random(),...l});guardar()}
function salvarLanc(){
 const v=+$('valor').value;
 if(!v)return;
 add({tipo:tipoAtual,desc:$('desc').value||$('cat').value,valor:v,cat:$('cat').value,data:$('data').value||hoje()});
 $('valor').value='';$('desc').value='';
 fechar();
}
function apagar(id){
 if(confirm('Apagar este lançamento?')){dados=dados.filter(d=>d.id!==id);guardar()}
}

function item(x){
 const c=CATS[x.cat]||'#94a3b8',e=x.tipo=='entrada';
 return T('div','class="row"',
  T('span','class="dot" style="background:'+c+'"','')+
  T('div','class="grow"',x.desc+T('small','',x.cat+' · '+x.data.slice(8)+'/'+x.data.slice(5,7)))+
  T('b','class="'+(e?'in':'out')+'"',(e?'+':'−')+brl(x.valor))+
  T('button','class="del" onclick="apagar('+x.id+')"','✕'));
}
function barra(nome,v,max,cor){
 return T('div','class="row"',
  T('div','class="grow"',nome+T('div','class="bar"',T('i','style="width:'+(v/max*100)+'%;background:'+cor+'"','')))+
  T('b','',brl(v)));
}

function render(){
 const m=$('mes').value;
 const d=dados.filter(x=>x.data.startsWith(m)).sort((a,b)=>b.data.localeCompare(a.data));
 const tin=soma(d,'entrada'),tout=soma(d,'saida');
 $('saldo').textContent=brl(tin-tout);
 $('tin').textContent=brl(tin);
 $('tout').textContent=brl(tout);
 const vazio=T('div','class="empty"','Nenhum lançamento neste mês');
 $('recentes').innerHTML=d.slice(0,5).map(item).join('')||vazio;
 $('lista').innerHTML=d.map(item).join('')||vazio;

 const max=Math.max(tin,tout,1);
 $('gbar').innerHTML=barra('Entrou',tin,max,'var(--in)')+barra('Saiu',tout,max,'var(--out)');

 const pc={};
 d.filter(x=>x.tipo=='saida').forEach(x=>pc[x.cat]=(pc[x.cat]||0)+x.valor);
 const es=Object.entries(pc).sort((a,b)=>b[1]-a[1]);
 if(!es.length){$('gpizza').innerHTML=vazio;$('legenda').innerHTML='';return}
 let acc=0;
 let svg='<svg viewBox="0 0 42 42" width="220" style="display:block;margin:0 auto 10px"><circle cx="21" cy="21" r="15.9155" fill="none" stroke="#eef1f6" stroke-width="6"/>';
 es.forEach(([c,v])=>{
  const p=v/tout*100;
  svg+='<circle cx="21" cy="21" r="15.9155" fill="none" stroke="'+(CATS[c]||'#94a3b8')+'" stroke-width="6" stroke-dasharray="'+p+' '+(100-p)+'" stroke-dashoffset="'+(25-acc)+'"/>';
  acc+=p;
 });
 svg+='<text x="21" y="22.5" text-anchor="middle" font-size="3.6" font-weight="700" fill="#1c2330">'+brl(tout)+'<'+'/text><'+'/svg>';
 $('gpizza').innerHTML=svg;
 $('legenda').innerHTML=es.map(([c,v])=>T('div','class="row"',
  T('span','class="dot" style="background:'+(CATS[c]||'#94a3b8')+'"','')+
  T('div','class="grow"',c+T('small','',Math.round(v/tout*100)+'%'))+
  T('b','',brl(v)))).join('');
}

function msg(t,cls){
 const d=document.createElement('div');
 d.className='msg '+(cls||'');d.textContent=t;
 $('chat').appendChild(d);$('chat').scrollTop=1e9;
}
function falar(t){
 try{const u=new SpeechSynthesisUtterance(t);u.lang='pt-BR';speechSynthesis.speak(u)}catch(e){}
}
async function enviar(texto){
 if(!texto)return;
 msg(texto,'me');$('txt').value='';
 if(!localStorage.chave){msg('Cole sua chave da API no campo abaixo primeiro.');return}
 const prompt='Você é o assistente de um app de finanças. Hoje é '+hoje()+'. Categorias: '+Object.keys(CATS).join(', ')+'. Responda SOMENTE com JSON no formato {"acao":"adicionar","tipo":"saida" ou "entrada","desc":"...","valor":0,"cat":"...","data":"AAAA-MM-DD","resposta":"frase curta"} ou {"acao":"resumo","resposta":"..."} se for uma pergunta. Frase do usuário: '+texto;
 try{
  const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':localStorage.chave,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:'claude-sonnet-4-5',max_tokens:300,messages:[{role:'user',content:prompt}]})});
  const j=await r.json();
  const t=j.content[0].text.replace(/\u0060{3}(json)?/g,'').trim();
  const o=JSON.parse(t);
  if(o.acao=='adicionar'){
   add({tipo:o.tipo,desc:o.desc,valor:+o.valor,cat:CATS[o.cat]?o.cat:'Outros',data:o.data||hoje()});
  }
  if(o.acao=='resumo'){
   const d=dados.filter(x=>x.data.startsWith($('mes').value));
   const e=soma(d,'entrada'),s=soma(d,'saida');
   o.resposta='Neste mês: entradas '+brl(e)+', gastos '+brl(s)+', saldo '+brl(e-s)+'.';
  }
  msg(o.resposta);falar(o.resposta);
 }catch(e){msg('Erro: confira a chave e a conexão.')}
}
function ouvir(){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){msg('Seu navegador não suporta voz. Use o texto.');return}
 const r=new SR();r.lang='pt-BR';
 r.onresult=e=>enviar(e.results[0][0].transcript);
 r.onerror=()=>msg('Não consegui ouvir. Tente de novo.');
 r.start();
}

$('mes').value=hoje().slice(0,7);
$('mes').onchange=render;
$('cat').innerHTML=Object.keys(CATS).map(c=>T('option','',c)).join('');
$('chave').value=localStorage.chave||'';
$('chave').onchange=e=>localStorage.chave=e.target.value;
render();
