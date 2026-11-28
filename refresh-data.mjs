import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const ROOT='https://go.dragonflyathletics.com/sites/OHSAA/7VPXNG';
const BOOSTERS='https://auroraallsportsboosters.org/';
const MAXPREPS='https://www.maxpreps.com/oh/aurora/aurora-greenmen/';
const MP_SLUG={'Baseball':'baseball','Boys Basketball':'boys-basketball','Girls Basketball':'girls-basketball','Cross Country':'cross-country','Football':'football','Boys Golf':'boys-golf','Girls Golf':'girls-golf','Gymnastics':'gymnastics','Ice Hockey':'ice-hockey','Boys Lacrosse':'boys-lacrosse','Girls Lacrosse':'girls-lacrosse','Boys Soccer':'boys-soccer','Girls Soccer':'girls-soccer','Softball':'softball','Swimming and Diving':'swimming','Boys Tennis':'boys-tennis','Girls Tennis':'girls-tennis','Track and Field':'track-field','Volleyball':'volleyball','Wrestling':'wrestling'};
const DRAGONFLY_CONFIG={'Baseball':['BA',null],'Boys Basketball':['BB','M'],'Girls Basketball':['BB','W'],'Cross Country':['CC',null],'Football':['FB',null],'Boys Golf':['GO','M'],'Girls Golf':['GO','W'],'Gymnastics':['GY',null],'Ice Hockey':['IH',null],'Boys Lacrosse':['LA','M'],'Girls Lacrosse':['LA','W'],'Boys Soccer':['SO','M'],'Girls Soccer':['SO','W'],'Softball':['SB',null],'Swimming and Diving':['SW',null],'Boys Tennis':['TE','M'],'Girls Tennis':['TE','W'],'Track and Field':['TO',null],'Volleyball':['VB',null],'Wrestling':['WR',null]};
const SPORTS=['Baseball','Boys Basketball','Girls Basketball','Cross Country','Football','Boys Golf','Girls Golf','Gymnastics','Ice Hockey','Boys Lacrosse','Girls Lacrosse','Boys Soccer','Girls Soccer','Softball','Swimming and Diving','Boys Tennis','Girls Tennis','Track and Field','Volleyball','Wrestling'];
const aliases={'boys basketball':'Boys Basketball','girls basketball':'Girls Basketball','cross country':'Cross Country','ice hockey':'Ice Hockey','swimming':'Swimming and Diving','track':'Track and Field','boys golf':'Boys Golf','girls golf':'Girls Golf','boys lacrosse':'Boys Lacrosse','girls lacrosse':'Girls Lacrosse','boys soccer':'Boys Soccer','girls soccer':'Girls Soccer','boys tennis':'Boys Tennis','girls tennis':'Girls Tennis'};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
const clean=s=>(s||'').replace(/\s+/g,' ').trim();
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},userAgent:'Mozilla/5.0 (compatible; AuroraGreenmenAthletics/2.0; public school schedule reader)'});
const sources=[]; const sports=[]; const notices=[];
let previous={sports:[]};
try{previous=JSON.parse(await fs.readFile(new URL('../public/data/data.json',import.meta.url),'utf8'));}catch{}
const previousByName=new Map((previous.sports||[]).map(s=>[s.name,s]));
const failures=[];
async function readPage(url){
 const page=await context.newPage();
 try{
  for(let attempt=1;;attempt++){
   try{await page.goto(url,{waitUntil:'domcontentloaded',timeout:65000});break;}
   catch(err){if(attempt>=2)throw err;await page.waitForTimeout(2500);}
  }
  await page.waitForTimeout(3200);
  const result=await page.evaluate(()=>{
   const links=[...document.querySelectorAll('a[href]')].map(a=>({text:(a.innerText||a.getAttribute('aria-label')||'').trim(),href:a.href,near:(a.closest('article,li,[class*=event],[class*=game],[class*=match]')?.innerText||'').slice(0,600)})).filter(x=>x.href);
   const images=[...document.images].map(i=>({alt:(i.alt||'').trim(),src:i.currentSrc||i.src,near:(i.closest('article,li,[class*=event],[class*=game],[class*=match]')?.innerText||'').slice(0,500)})).filter(i=>i.src&&i.alt);
   const rows=[...document.querySelectorAll('tr')].map(tr=>[...tr.querySelectorAll('th,td')].map(c=>(c.innerText||'').trim()).filter(Boolean)).filter(r=>r.length);
   return {text:(document.body?.innerText||'').slice(0,140000),links,images,rows,title:document.title};
  });
  return result;
 }catch(e){console.warn('Could not read',url,e.message);failures.push({url,error:String(e.message).slice(0,160)});return {text:'',links:[],images:[],rows:[],title:''};}
 finally{await page.close();}
}
function getSportName(label){const l=clean(label).toLowerCase();return SPORTS.find(s=>l.includes(s.toLowerCase()))||Object.entries(aliases).find(([k])=>l.includes(k))?.[1]||null;}
function eventRecords(text,name,url,images=[],links=[]){
 const lines=text.split(/\n+/).map(clean).filter(Boolean);const events=[];const seen=new Set();
 const dateRe=/\b(?:MON|TUE|WED|THU|FRI|SAT|SUN)\s+\d{1,2}\/\d{1,2}\/\d{2,4}\b/i;
 for(let i=0;i<lines.length;i++){
  if(!dateRe.test(lines[i]))continue;
  const context=lines.slice(i,Math.min(i+13,lines.length));const full=context.join(' · ');
  const dateLabel=lines[i].replace(/\s+/g,' ');if(seen.has(dateLabel+'|'+full.slice(0,90)))continue;seen.add(dateLabel+'|'+full.slice(0,90));
  const status=full.match(/\b(Scheduled|Final|Cancelled|Canceled|Postponed|In Progress|Forfeit|Completed|TBD)\b/i)?.[1]||'Scheduled';
  const time=full.match(/\b\d{1,2}:\d{2}\s*(?:AM|PM)\b/i)?.[0]||'';
  const opponentMatch=full.match(/(?:vs\.?|versus|@)\s*([^·\n]+)/i);
  let opponent=opponentMatch?clean(opponentMatch[1]).replace(/\b(?:Scheduled|Final|Cancelled|Canceled|Postponed|Watch|Directions)\b.*$/i,'').replace(/\s*(?:logo)?(?:Away|Home)$/i,'').trim():'';
  if(!opponent){const logoLine=context.find(x=>/logo\s*(?:@|vs)/i.test(x));if(logoLine)opponent=clean(logoLine.replace(/^.*?Image:\s*/i,'').replace(/\s*logo.*$/i,'').replace(/\s*(?:Away|Home)$/i,''));}
  if(!opponent)opponent=clean(context.find(x=>/High School|Schools|Academy|Bulldogs|Tigers|Warriors|Rockets|Comets|Greenmen/i.test(x)&&!x.includes('Aurora City Schools'))||'');
  const venueMatch=full.match(/(?:Location|Venue|at)\s*[:·]?\s*([^·]+)/i);
  const venue=venueMatch?clean(venueMatch[1]):clean(context.find(x=>/(?:stadium|arena|field|gymnasium|gym|pool|ice rink|pavilion|the pond|high school)/i.test(x)&&!x.toLowerCase().includes((opponent||'').toLowerCase())&&!/boys|girls|varsity|junior/i.test(x))||'');
  const home=/\bvs\.?\b|\bversus\b/i.test(full)||/logo\s*vs/i.test(full);
  const canceled=/cancel/i.test(status);
  const score=full.match(/\b([WLT])\s*(\d{1,3})[-–:](\d{1,3})\b/i);
  const eventLink=links.find(a=>/watch|stream|live|replay/i.test(a.text+' '+a.href)&&((a.near||'').toLowerCase().includes((opponent||'').toLowerCase())||(a.near||'').includes(dateLabel)));
  const mapQuery=venue?`${venue}, Ohio`:'';
  const sourceImg=images.find(img=>img.alt&&opponent&&img.near.toLowerCase().includes(opponent.toLowerCase())&&/dragonflyathletics\.com|aurora-schools\.org/i.test(img.src));
  events.push({id:`${slug(name)}-${events.length+1}`,dateLabel,time,opponent,home,venue,status:canceled?'Cancelled':score?'Final':status,result:score?`${score[1].toUpperCase()} ${score[2]}-${score[3]}`:'',directionsUrl:mapQuery?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`:'',streamUrl:eventLink?.href||'',opponentLogo:sourceImg?{src:sourceImg.src,alt:sourceImg.alt,sourceUrl:url}:null,sourceUrl:url,level:''});
 }
 return events;
}
function dateKey(label){const t=clean(label);let m=t.match(/(\d{1,2})\/(\d{1,2})/);if(m)return `${Number(m[1])}/${Number(m[2])}`;m=t.match(/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})/i);if(m){const mon=t.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i)?.[1];const months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];return `${months.indexOf(mon.toLowerCase())+1}/${Number(m[1])}`;}return ''; }
function maxprepsEvents(rows,name,url){
 const out=[];const year=new Date().getFullYear();
 for(const row of rows){const line=clean(row.join(' | '));const date=line.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);if(!date)continue;
  const result=line.match(/\b([WLT])\s*(\d{1,3})[-–:](\d{1,3})\b/i);const time=line.match(/\b\d{1,2}:?\d{0,2}\s*(?:am|pm)\b/i)?.[0]||'';
  const opponent=row.find(c=>/vs\.?|@/.test(c))||row.find(c=>!/^\d/.test(c)&&!/watch|box score|game info|result/i.test(c));
  if(!opponent)continue;const opp=clean(opponent.replace(/^.*?(?:vs\.?|@)\s*/i,'').replace(/\s+[WLT]\s*\d.*$/i,''));if(!opp)continue;
  const month=Number(date[1]),day=Number(date[2]),yr=date[3]?Number(date[3].length===2?'20'+date[3]:date[3]):year;
  const d=new Date(Date.UTC(yr,month-1,day));const dateLabel=d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  const key=`${dateLabel}|${opp.toLowerCase()}`;if(out.some(e=>e._key===key))continue;
  out.push({id:`${slug(name)}-mp-${out.length+1}`,dateLabel,time,opponent:opp,home:/^vs\.?/i.test(opponent)||/\bvs\.?\b/i.test(line),venue:'',status:result?'Final':'Scheduled',result:result?`${result[1].toUpperCase()} ${result[2]}-${result[3]}`:'',directionsUrl:'',streamUrl:row.some(c=>/watch/i.test(c))?url:'',sourceUrl:url,sourceName:'MaxPreps',_key:key});
 }
 return out;
}
function tableRoster(rows){const out=[];for(const r of rows){const cells=r.map(clean).filter(Boolean);if(cells.length<2||cells.some(c=>/^(player|name|roster|number|grade|position)$/i.test(c)))continue;const name=cells.find(c=>/^[A-Z][A-Za-z.'’-]+(?:\s+[A-Z][A-Za-z.'’-]+){1,3}$/.test(c));if(!name||/^(Aurora|Greenmen|Varsity|Junior Varsity)$/i.test(name))continue;const number=cells.find(c=>/^#?\d{1,2}$/.test(c))?.replace('#','')||'';const position=cells.find(c=>/^(?:QB|RB|WR|TE|OL|DL|LB|DB|G|F|C|P|K|D|M|A|S|INF|OF|UTL)$/i.test(c))||'';if(!out.some(x=>x.name===name))out.push({name,number,position});}return out;}
function maxprepsRoster(rows){return rows.filter(r=>r.length>=2&&r.some(c=>/^\d{1,2}$/.test(c))&&r.some(c=>/[A-Za-z]{2,}/.test(c))).map(r=>({number:r.find(c=>/^\d{1,2}$/.test(c))||'',name:r.find(c=>/[A-Za-z]{2,}/.test(c))||'',position:r.find(c=>/^(?:QB|RB|WR|TE|OL|DL|LB|DB|G|F|C|P|K|D|M|A|S|INF|OF|P|C|UTL)$/i.test(c))||''})).filter(p=>p.name);}
function maxprepsStaff(text){const out=[];const seen=new Set();const lines=text.split(/\n+/).map(clean).filter(Boolean);for(let i=0;i<lines.length;i++){if(/^(Head Coach|Assistant Coach|Coach)$/i.test(lines[i])&&lines[i+1]&&!seen.has(lines[i+1])){seen.add(lines[i+1]);out.push({name:lines[i+1],role:lines[i]});}else if(/^(Head Coach|Assistant Coach)$/i.test(lines[i+1]||'')&&lines[i]&&!seen.has(lines[i])){seen.add(lines[i]);out.push({name:lines[i],role:lines[i+1]});}}return out;}
const booster=await readPage(BOOSTERS);sources.push({name:'Aurora All Sports Boosters',url:BOOSTERS,description:'Aurora athletics directory and official DragonFly sport links',type:'directory'});
const sportLinks=booster.links.filter(x=>x.href.includes('dragonflyathletics.com')&&x.href.includes('sport='));
const codeByName={},urlByName={};
for(const name of SPORTS){const [code,team]=DRAGONFLY_CONFIG[name];codeByName[name]=code;urlByName[name]=`${ROOT}/about?sport=${code}${team?`&team=${team}`:''}`;}
// Preserve any future sport links discovered on the boosters page, but do not depend on anchor labels (the site uses generic 'click here' labels).
for(const link of sportLinks){const code=new URL(link.href).searchParams.get('sport');const name=getSportName(link.text);if(name&&code&&!codeByName[name]){codeByName[name]=code;urlByName[name]=link.href;}}
const allUrl=`${ROOT}/schedule?team=all&range=season`;
const all=await readPage(allUrl);sources.push({name:'DragonFly Athletics — All Sports',url:allUrl,description:'Primary official athletics schedules, events and team links',type:'primary'});
for(const name of SPORTS){
 const old=previousByName.get(name)||{};const code=codeByName[name];
 const scheduleUrl=urlByName[name]||`${ROOT}/schedule?team=all&range=season`;
 const aboutUrl=code?urlByName[name]:scheduleUrl;
 const p=code?await readPage(aboutUrl):{text:'',links:[],images:[],rows:[]};
 const mpBase=`${MAXPREPS}${MP_SLUG[name]||slug(name)}/`;
 const mpSchedule=await readPage(`${mpBase}schedule/`);
 const mpRoster=await readPage(`${mpBase}roster/`);
 const mpStaff=await readPage(`${mpBase}staff/`);
 const findLink=(terms)=>p.links.find(x=>terms.test(x.text+' '+x.href))?.href||all.links.find(x=>terms.test(x.text+' '+x.href)&&(()=>{try{return new URL(x.href).searchParams.get('sport')===code}catch{return false}})())?.href;
 const rosterUrl=findLink(/roster/i)||`${ROOT}/about?sport=${encodeURIComponent(code||'')}`;
 const staffUrl=findLink(/staff|coach/i)||`${ROOT}/about?sport=${encodeURIComponent(code||'')}`;
 const dragonRoster=rosterUrl!==aboutUrl?await readPage(rosterUrl):{text:'',rows:[]};
 const dragonStaff=staffUrl!==aboutUrl&&staffUrl!==rosterUrl?await readPage(staffUrl):{text:'',rows:[]};
 const events=eventRecords(p.text||'',name,aboutUrl,p.images,p.links);
 const supplementalEvents=maxprepsEvents(mpSchedule.rows||[],name,`${mpBase}schedule/`);
 // DragonFly remains authoritative; supplemental results fill matching event gaps or provide a clearly sourced schedule when DragonFly has no public rows.
 let finalEvents=events.length?events.map(e=>{const m=supplementalEvents.find(x=>dateKey(x.dateLabel)===dateKey(e.dateLabel)&&((x.opponent||'').toLowerCase().includes((e.opponent||'').toLowerCase())||(e.opponent||'').toLowerCase().includes((x.opponent||'').toLowerCase())));return m&&!e.result?{...e,result:m.result,status:m.result?'Final':e.status,supplementalSourceUrl:m.sourceUrl}:e;}):supplementalEvents;
 if(events.length){for(const m of supplementalEvents){const duplicate=finalEvents.some(e=>dateKey(e.dateLabel)===dateKey(m.dateLabel)&&(e.opponent||'').toLowerCase()===(m.opponent||'').toLowerCase());if(!duplicate)finalEvents.push(m);}}
 // Stable ids (date + opponent) so alerts and history survive reordering between runs.
 const evKey=e=>`${dateKey(e.dateLabel)}|${slug(e.opponent||'tba')}`;
 finalEvents=finalEvents.map(e=>({...e,id:`${slug(name)}-${dateKey(e.dateLabel).replace('/','-')||'x'}-${slug(e.opponent||'tba')}`.slice(0,90)}));
 // Keep completed games from earlier runs even if the source drops them (season history / record).
 {const have=new Set(finalEvents.map(evKey));for(const o of old.events||[]){if((o.result||/final|completed|forfeit/i.test(o.status||''))&&!have.has(evKey(o))){finalEvents.push({...o,id:o.id});have.add(evKey(o));}}}
 if(!finalEvents.length)finalEvents=old.events||[];
 finalEvents=finalEvents.map(({_key,...e})=>e);
 const roster=maxprepsRoster(mpRoster.rows||[]);
 const verifiedRoster=roster.length?roster:tableRoster(dragonRoster.rows||[]);
 const staff=maxprepsStaff(mpStaff.text||'');
 const verifiedStaff=staff.length?staff:maxprepsStaff((dragonStaff.text||'')+'\n'+(p.text||''));
 const sourceLinks={schedule:scheduleUrl,about:aboutUrl,roster:rosterUrl,staff:staffUrl};
 // Individual team pages on MaxPreps are supplemental discovery links; values are not fabricated from URLs.
 const maxprepsUrl=mpBase;
 const finalRoster=verifiedRoster.length?verifiedRoster:(old.roster||[]);
 const finalStaff=verifiedStaff.length?verifiedStaff:(old.staff||[]);
 sports.push({name,code:code||null,events:finalEvents,roster:finalRoster,staff:finalStaff,seasonRecord:old.seasonRecord||null,links:{...sourceLinks,maxpreps:maxprepsUrl,maxprepsSchedule:`${mpBase}schedule/`,maxprepsRoster:`${mpBase}roster/`,maxprepsStaff:`${mpBase}staff/`},sources:[{name:'DragonFly Athletics',url:aboutUrl,priority:1},{name:'MaxPreps',url:maxprepsUrl,priority:2}],dataStatus:{schedule:events.length?'Retrieved from DragonFly':supplementalEvents.length?'Retrieved from MaxPreps supplemental schedule':old.events?.length?'Retained previous source snapshot':'Not publicly retrieved',roster:roster.length?'Retrieved from MaxPreps':verifiedRoster.length?'Retrieved from DragonFly':old.roster?.length?'Retained previous source snapshot':'Not yet publicly retrieved',staff:staff.length?'Retrieved from MaxPreps':verifiedStaff.length?'Retrieved from DragonFly':old.staff?.length?'Retained previous source snapshot':'Not yet publicly retrieved'},sourceText:(p.text||'').slice(0,7000)});
}
// Include known supplemental source indexes. Data is not merged without a matching team/source record.
sources.push({name:'MaxPreps — Aurora Greenmen',url:MAXPREPS,description:'Supplemental team schedules, results, rosters, staff, standings and video links',type:'supplemental'});
sources.push({name:'Ohio Scholastic Soccer Coaches Association',url:'https://www.ossca.org/',description:'Supplemental Ohio soccer schedules and results',type:'supplemental'});
sources.push({name:'GoFan — Aurora High School',url:'https://gofan.co/school/OH119',description:'Official event tickets and selected event listings',type:'tickets'});
for(const s of sports){for(const e of s.events){const before=(previous.sports||[]).find(x=>x.name===s.name)?.events?.find(x=>x.id===e.id);if(before&&before.status!==e.status)notices.push({type:'status-change',sport:s.name,eventId:e.id,message:`${s.name}: ${e.opponent||'event'} status changed from ${before.status} to ${e.status}`,date:e.dateLabel});}}
const health={pagesFailed:failures.length,failures:failures.slice(0,12),sportsWithSchedule:sports.filter(x=>x.events.length).length,sportsWithRoster:sports.filter(x=>x.roster.length).length,sportsWithStaff:sports.filter(x=>x.staff.length).length,totalSports:sports.length};
const out={updatedAt:new Date().toISOString(),health,source:'DragonFly Athletics (primary); supplemental sources linked for verification',sports,sources,notices,logoPolicy:{primary:'public/greenmen-logo.png',primaryDescription:'Exact image supplied by the user; no generated or substituted school marks.',opponentLogos:'Only exact image assets found in a matching event context on an official source page are retained. Unknown or unverified opponent logos are omitted.',districtLogo:'Not required; user-supplied mascot is the sole Aurora logo.'},refreshNotes:'The scheduled job reads public DragonFly pages and links. Event extraction depends on publicly rendered content. Rosters/staff/results/streams are only marked as populated when a source exposes verifiable records. Missing data remains explicitly missing; no fabricated records or logos are inserted.'};
await fs.mkdir(new URL('../public/data/',import.meta.url),{recursive:true});
await fs.mkdir(new URL('../data/',import.meta.url),{recursive:true});
await fs.writeFile(new URL('../public/data/data.json',import.meta.url),JSON.stringify(out,null,2));
await fs.writeFile(new URL('../data/source-snapshot.json',import.meta.url),JSON.stringify({updatedAt:out.updatedAt,allSportsText:all.text.slice(0,60000),sports:sports.map(s=>({name:s.name,url:s.links.about,text:s.sourceText}))},null,2));
await browser.close();
console.log(`Refreshed ${sports.length} sports; retained/retrieved ${sports.reduce((n,s)=>n+s.events.length,0)} event records; ${notices.length} status changes.`);
