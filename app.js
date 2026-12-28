'use strict';
{
const $=(s)=>document.querySelector(s);
// Alle Texte aus den Datendateien laufen über textContent, nie über innerHTML.
const el=(name,klasse,...kinder)=>{const e=document.createElement(name);if(klasse)e.className=klasse;e.append(...kinder.filter((k)=>k!=null&&k!==''));return e};
const svgEl=(name,attr,text)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',name);for(const k in attr)e.setAttribute(k,attr[k]);if(text!=null)e.textContent=text;return e};
const eur=(n)=>n==null?'kein Preis':n.toLocaleString('de-DE',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2})+' €';
const zahl=(n,d=0)=>n.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});
const tag=(s)=>s?s.split('-').reverse().join('.'):'unbekannt';
const zeit=(s)=>Date.parse(s+'T00:00:00Z');
const link=(url,text)=>{if(!/^https?:\/\//.test(url||''))return null;const a=el('a','',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const laden=async(datei)=>{const r=await fetch('daten/'+datei+'.json',{cache:'no-cache'});if(!r.ok)throw new Error(datei+': '+r.status);return r.json()};

function auswerten(k){
  const {ausgangswert:a,gewicht:g}=k.bewertung;
  const liste=k.modelle.map((m)=>{
    const verlauf=k.preise.filter((p)=>p.modell===m.id).sort((x,y)=>x.datum<y.datum?-1:x.datum>y.datum?1:0);
    const jetzt=verlauf[verlauf.length-1],vorher=verlauf[verlauf.length-2];
    return {...m,verlauf,jetzt,preis:jetzt?jetzt.preis:null,
      aenderung:vorher?Math.round((jetzt.preis-vorher.preis)*100)/100:null,vorher,
      tief:verlauf.length?verlauf.reduce((x,y)=>y.preis<x.preis?y:x):null,
      wert:(m.sterne*m.bewertungen+a*g)/(m.bewertungen+g)};
  });
  const fav=liste.find((m)=>m.id===k.favorit);
  for(const m of liste){
    m.plus=[];m.minus=[];
    if(!fav||m===fav)continue;
    if(m.preis!=null&&fav.preis!=null){const d=Math.round(m.preis-fav.preis);if(d<0)m.plus.push(eur(-d)+' günstiger');if(d>0)m.minus.push(eur(d)+' teurer')}
    for(const q of k.merkmale){
      const x=m[q.feld],y=fav[q.feld];
      if(!q.besser||x==null||y==null||x===y)continue;
      ((x>y)===(q.besser==='mehr')?m.plus.push(q.plus):m.minus.push(q.minus));
    }
    if(Math.abs(m.wert-fav.wert)>=0.05)(m.wert>fav.wert?m.plus.push('besser bewertet'):m.minus.push('schlechter bewertet'));
    if(fav.risiko&&!m.risiko)m.plus.push('kein Hinweis auf: '+fav.risiko);
    if(m.risiko&&!fav.risiko)m.minus.push(m.risiko);
  }
  return {liste,fav};
}

function aenderungText(m){
  if(m.aenderung==null)return null;
  if(m.aenderung===0)return el('span','leise','unverändert seit '+tag(m.vorher.datum));
  return el('span',m.aenderung<0?'gut':'schlecht',eur(Math.abs(m.aenderung))+(m.aenderung<0?' günstiger':' teurer')+' als am '+tag(m.vorher.datum));
}

const beobachter=new ResizeObserver((e)=>{for(const x of e)if(x.contentRect.width)x.target.zeichnen()});
function verlaufsbild(k,m,bereich){
  const box=el('div','bild'),svg=svgEl('svg',{role:'img','aria-label':'Preisverlauf '+m.name+': '+m.verlauf.map((p)=>tag(p.datum)+' '+eur(p.preis)).join(', ')});
  const tipp=el('div','tipp');tipp.hidden=true;box.append(svg,tipp);
  if(!m.verlauf.length)return el('p','leise','Noch kein Preis erfasst.');
  const G=[['Wunsch',k.preisgrenzen.wunsch],['Höchst',k.preisgrenzen.hoechst]].filter((g)=>g[1]!=null);
  svg.zeichnen=()=>{
    const W=svg.clientWidth,H=190,l=4,r=104,o=22,u=26;
    const x=(t)=>bereich.t1===bereich.t0?l+8:l+8+(t-bereich.t0)/(bereich.t1-bereich.t0)*(W-l-r-16);
    const y=(p)=>o+(bereich.hoch-p)/(bereich.hoch-bereich.tief)*(H-o-u);
    svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.replaceChildren();
    for(const [n,p] of G){svg.append(svgEl('line',{class:'grenze',x1:l,x2:W-r,y1:y(p),y2:y(p)}),svgEl('text',{x:W,y:y(p)+4,'text-anchor':'end'},n+' '+eur(p)))}
    svg.append(svgEl('text',{x:l,y:H-6},tag(new Date(bereich.t0).toISOString().slice(0,10))),svgEl('text',{x:W-r,y:H-6,'text-anchor':'end'},tag(new Date(bereich.t1).toISOString().slice(0,10))));
    const pt=m.verlauf.map((p)=>({p,x:x(zeit(p.datum)),y:y(p.preis)}));
    svg.append(svgEl('path',{class:'linie',d:pt.map((q,i)=>(i?'L':'M')+q.x+' '+q.y).join('')}));
    for(const q of pt)svg.append(svgEl('circle',{class:'punkt',cx:q.x,cy:q.y,r:5}));
    svg.onpointermove=svg.onpointerdown=(e)=>{
      const mx=e.clientX-svg.getBoundingClientRect().left,q=pt.reduce((a,b)=>Math.abs(b.x-mx)<Math.abs(a.x-mx)?b:a);
      tipp.textContent=tag(q.p.datum)+': '+eur(q.p.preis)+', '+q.p.haendler;tipp.hidden=false;
      tipp.style.left=Math.max(0,Math.min(q.x-tipp.offsetWidth/2,W-tipp.offsetWidth))+'px';
      tipp.style.top=(q.y>70?q.y-tipp.offsetHeight-12:q.y+14)+'px';
    };
    svg.onpointerleave=()=>{tipp.hidden=true};
  };
  beobachter.observe(svg);
  return box;
}

function eckdaten(k,m){
  const d=el('dl'),zeile=(n,w)=>w!=null&&w!==''&&d.append(el('dt','',n),el('dd','',w));
  if(m.tief)zeile('Tiefster erfasster Preis',eur(m.tief.preis)+' am '+tag(m.tief.datum));
  zeile('Bewertung bei Amazon',zahl(m.sterne,1)+' Sterne aus '+zahl(m.bewertungen));
  for(const q of k.merkmale){const w=m[q.feld];if(w==null||w==='')continue;zeile(q.name,q.werte&&q.werte[w]!=null?q.werte[w]:typeof w==='number'?zahl(w)+(q.einheit?' '+q.einheit:''):w)}
  return d;
}
function texte(k,m){return k.texte.filter((t)=>m[t.feld]).map((t)=>el('p','absatz',el('b','',t.name+': '),m[t.feld]))}
const warnung=(m)=>m.risiko?el('p','absatz schlecht',m.risiko+': Garantie und Ersatzteile sind unsicher. ',link(m.risikoquelle,'Bericht')||''):null;
const haendler=(m)=>m.jetzt?el('p','',m.jetzt.haendler+', Stand '+tag(m.jetzt.datum)+'. ',link(m.jetzt.quelle,'Preisquelle')||''):null;

function zeigen(k){
  const {liste,fav}=auswerten(k);
  const alle=k.preise.map((p)=>p.preis).concat([k.preisgrenzen.wunsch,k.preisgrenzen.hoechst].filter((n)=>n!=null)),tage=k.preise.map((p)=>zeit(p.datum));
  const bereich={t0:Math.min(...tage),t1:Math.max(...tage),tief:Math.min(...alle)-20,hoch:Math.max(...alle)+20};
  const teile=[];
  if(fav)teile.push(el('section','band favorit',el('div','spalten',
    el('div','',el('p','','Favorit'),el('h2','',fav.name),el('p','preis',eur(fav.preis)),el('p','',aenderungText(fav)),haendler(fav),warnung(fav)),
    el('div','',verlaufsbild(k,fav,bereich))),
    el('div','spalten absatz',el('div','',...texte(k,fav)),eckdaten(k,fav))));
  teile.push(el('p','band stand klein leise','Zuletzt geprüft am '+tag(k.geprueft)+'. Preise werden täglich geprüft und können sich beim Händler schon geändert haben.'));

  const suche=el('input');suche.id='suche';suche.type='search';suche.placeholder='Modell oder Marke';
  const sort=el('select');sort.id='sortierung';
  for(const [w,t] of [['preis','Günstigster Preis'],['wert','Beste Bewertung'],['aenderung','Stärkste Preissenkung']]){const o=el('option','',t);o.value=w;sort.append(o)}
  const grenze=el('select');grenze.id='preisgrenze';
  for(const [w,t] of [['','Alle Preise'],...[...new Set([k.preisgrenzen.wunsch,k.preisgrenzen.hoechst])].filter((n)=>n!=null).map((n)=>[n,'Unter '+eur(n)])]){const o=el('option','',t);o.value=w;grenze.append(o)}
  const feld=(t,e)=>el('label','',t,e);
  const ziel=el('div');
  const eintraege=liste.filter((m)=>m!==fav).map((m)=>{
    const s=el('summary','',el('h3','',m.name),el('b','',eur(m.preis)),el('span','klein leise',zahl(m.sterne,1)+' Sterne aus '+zahl(m.bewertungen)),el('span','klein rechts',aenderungText(m)));
    const v=fav&&(m.plus.length||m.minus.length)?el('div','absatz',el('b','','Gegenüber dem Favoriten'),m.plus.length?el('p','','Besser: '+m.plus.join(', ')+'.'):null,m.minus.length?el('p','','Schwächer: '+m.minus.join(', ')+'.'):null):null;
    const d=el('details','',s,el('div','mehr',el('div','spalten',el('div','',haendler(m),verlaufsbild(k,m,bereich),warnung(m)),eckdaten(k,m)),v,...texte(k,m)));
    d.id=m.id;return {m,d};
  });
  const ordnen=()=>{
    const q=suche.value.trim().toLowerCase(),g=grenze.value?+grenze.value:Infinity;
    const f={preis:(a,b)=>(a.preis??1e9)-(b.preis??1e9),wert:(a,b)=>b.wert-a.wert,aenderung:(a,b)=>(a.aenderung??0)-(b.aenderung??0)}[sort.value];
    const da=eintraege.filter(({m})=>m.name.toLowerCase().includes(q)&&(g===Infinity||(m.preis!=null&&m.preis<g))).sort((a,b)=>f(a.m,b.m)||a.m.name.localeCompare(b.m.name));
    ziel.replaceChildren(...(da.length?da.map((e)=>e.d):[el('p','leise','Kein Modell passt zu dieser Auswahl.')]));
  };
  suche.oninput=sort.onchange=grenze.onchange=ordnen;ordnen();
  teile.push(el('section','band liste',el('h2','',fav?'Alternativen zum Favoriten':'Alle Modelle'),el('p','leise',k.beschreibung),el('div','steuer',feld('Suchen',suche),feld('Sortieren nach',sort),feld('Preisgrenze',grenze)),ziel));

  const kr=el('dl');
  for(const [n,w] of [['Wunschpreis',k.preisgrenzen.wunsch],['Höchstpreis',k.preisgrenzen.hoechst]])if(w!=null)kr.append(el('dt','',n),el('dd','',eur(w)));
  for(const c of k.kriterien)kr.append(el('dt','',c.name),el('dd','',c.wert+'. ',el('span','leise',c.wirkung)));
  kr.append(el('dt','','Sortierung nach Bewertung'),el('dd','',el('span','leise','Bei wenigen Bewertungen zählt die Note weniger. Sie wird dann in Richtung '+zahl(k.bewertung.ausgangswert,1)+' Sterne gezogen.')));
  teile.push(el('section','band kriterien',el('h2','','So wird ausgewählt'),kr));
  $('#inhalt').replaceChildren(...teile);
}

let kategorien=[],lauf=0;
async function start(){
  const nr=++lauf;
  try{
    if(!kategorien.length)kategorien=await laden('kategorien');
    const k=kategorien.find((x)=>x.id===decodeURIComponent(location.hash.slice(1)))||kategorien[0];
    const nav=$('#kategorien');nav.hidden=kategorien.length<2;
    nav.replaceChildren(...kategorien.map((x)=>{const a=el('a','',x.name);a.href='#'+x.id;if(x===k)a.setAttribute('aria-current','page');return a}));
    const d=await laden(k.id);
    if(nr!==lauf)return;
    document.title='Preistracker '+k.name;$('h1').textContent=kategorien.length<2?'Preistracker '+k.name:'Preistracker';
    beobachter.disconnect();zeigen(d);
  }catch(f){
    console.error(f);if(nr!==lauf)return;
    const b=el('button','','Erneut versuchen');b.onclick=start;
    $('#inhalt').replaceChildren(el('div','band liste',el('p','','Die Preise konnten nicht geladen werden. Prüfe deine Internetverbindung.'),b));
  }
}
addEventListener('hashchange',start);
start();
}
