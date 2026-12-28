// Trägt neue Preise ein und prüft alle Datendateien.
//   node werkzeug/eintragen.mjs                                   nur prüfen
//   node werkzeug/eintragen.mjs <kategorie> <JJJJ-MM-TT> [neu.json]
// Das Datum ist der Tag der Prüfung. neu.json: [{"modell":"<id>","datum":"JJJJ-MM-TT","preis":399,"haendler":"…","quelle":"https://…"}]
import fs from 'node:fs';
const ordner=new URL('../daten/',import.meta.url);
const lesen=(id)=>JSON.parse(fs.readFileSync(new URL(id+'.json',ordner),'utf8'));
const tagOk=(d)=>/^\d{4}-\d\d-\d\d$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().startsWith(d);
function pruefen(k){
  const fehler=[],ids=new Set(k.modelle.map((m)=>m.id)),gesehen=new Set();
  if(ids.size!==k.modelle.length)fehler.push('Modell-IDs doppelt');
  if(k.favorit&&!ids.has(k.favorit))fehler.push('Favorit fehlt in modelle: '+k.favorit);
  if(!tagOk(k.geprueft))fehler.push('geprueft ist kein Datum');
  for(const p of k.preise){
    const wo=p.modell+' '+p.datum;
    if(!ids.has(p.modell))fehler.push('Unbekanntes Modell: '+wo);
    if(!tagOk(p.datum)||p.datum>k.geprueft)fehler.push('Datum ungültig oder nach der Prüfung: '+wo);
    if(typeof p.preis!=='number'||!(p.preis>0))fehler.push('Preis ungültig: '+wo);
    if(!p.haendler||!/^https?:\/\//.test(p.quelle||''))fehler.push('Händler oder Quelle fehlt: '+wo);
    if(gesehen.has(wo))fehler.push('Doppelt: '+wo);gesehen.add(wo);
  }
  return fehler;
}
function schreiben(k){
  let s=JSON.stringify(k,(n,v)=>n==='modelle'||n==='preise'?'@'+n:v,2);
  for(const n of ['modelle','preise'])s=s.replace(`"@${n}"`,()=>'[\n'+k[n].map((x)=>'    '+JSON.stringify(x)).join(',\n')+'\n  ]');
  fs.writeFileSync(new URL(k.id+'.json',ordner),s+'\n');
}
const [id,datum,datei]=process.argv.slice(2);
let geaendert=null;
if(id){
  geaendert=lesen(id);geaendert.geprueft=datum;
  for(const {modell,datum:d,preis,haendler,quelle} of datei?JSON.parse(fs.readFileSync(datei,'utf8')):[]){
    geaendert.preise=geaendert.preise.filter((p)=>!(p.modell===modell&&p.datum===d));
    geaendert.preise.push({modell,datum:d,preis,haendler,quelle});
  }
}
const alle=lesen('kategorien').map((x)=>geaendert&&x.id===id?geaendert:lesen(x.id));
if(geaendert&&!alle.includes(geaendert))throw new Error('Kategorie fehlt in kategorien.json: '+id);
const fehler=alle.flatMap((k)=>pruefen(k).map((f)=>k.id+': '+f));
if(fehler.length){console.error(fehler.join('\n'));process.exit(1)}
if(geaendert)schreiben(geaendert);
console.log('In Ordnung: '+alle.map((k)=>`${k.id} mit ${k.modelle.length} Modellen und ${k.preise.length} Preisen, geprüft ${k.geprueft}`).join('; '));
