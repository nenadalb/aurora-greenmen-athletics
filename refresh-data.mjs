import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import { schoolYear, inSchoolYear, toIso, sameOpponent, parseMaxPreps, parseOhioVarsity, parseJoeEitel, ohioVarsityCandidates, pageMatchesSeason, mergeEvents, finalizeEvents } from './season.mjs';

const DEADLINE=Date.now()+26*60*1000; // stop visiting pages after 26 minutes so the run always finishes and saves
const SY=schoolYear(); // only this school year (Aug 1 - Jul 31) is ever published
console.log(`School year ${SY.long}: ${SY.start} to ${SY.end}`);

const ROOT='https://go.dragonflyathletics.com/sites/OHSAA/7VPXNG';
const BOOSTERS='https://auroraallsportsboosters.org/';
const MAXPREPS='https://www.maxpreps.com/oh/aurora/aurora-greenmen/';
const MP_PATHS={'Baseball':['baseball'],'Boys Basketball':['basketball'],'Girls Basketball':['basketball/girls'],'Cross Country':['cross-country'],'Football':['football'],'Boys Golf':['golf'],'Girls Golf':['golf/girls'],'Gymnastics':['gymnastics','gymnastics/girls'],'Ice Hockey':['ice-hockey'],'Boys Lacrosse':['lacrosse'],'Girls Lacrosse':['lacrosse/girls'],'Boys Soccer':['soccer'],'Girls Soccer':['soccer/girls'],'Softball':['softball'],'Swimming and Diving':['swimming-and-diving','swimming'],'Boys Tennis':['tennis'],'Girls Tennis':['tennis/girls'],'Track and Field':['track-and-field','track-and-field-outdoor'],'Volleyball':['volleyball'],'Wrestling':['wrestling']};
const DRAGONFLY_CONFIG={'Baseball':['BA',null],'Boys Basketball':['BB','M'],'Girls Basketball':['BB','W'],'Cross Country':['CC',null],'Football':['FB',null],'Boys Golf':['GO','M'],'Girls Golf':['GO','W'],'Gymnastics':['GY',null],'Ice Hockey':['IH',null],'Boys Lacrosse':['LA','M'],'Girls Lacrosse':['LA','W'],'Boys Soccer':['SO','M'],'Girls Soccer':['SO','W'],'Softball':['SB',null],'Swimming and Diving':['SW',null],'Boys Tennis':['TE','M'],'Girls Tennis':['TE','W'],'Track and Field':['TO',null],'Volleyball':['VB',null],'Wrestling':['WR',null]};
const SPORTS=['Baseball','Boys Basketball','Girls Basketball','Cross Country','Football','Boys Golf','Girls Golf','Gymnastics','Ice Hockey','Boys Lacrosse','Girls Lacrosse','Boys Soccer','Girls Soccer','Softball','Swimming and Diving','Boys Tennis','Girls Tennis','Track and Field','Volleyball','Wrestling'];
const aliases={'boys basketball':'Boys Basketball','girls basketball':'Girls Basketball','cross country':'Cross Country','ice hockey':'Ice Hockey','swimming':'Swimming and Diving','track':'Track and Field','boys golf':'Boys Golf','girls golf':'Girls Golf','boys lacrosse':'Boys Lacrosse','girls lacrosse':'Girls Lacrosse','boys soccer':'Boys Soccer','girls soccer':'Girls Soccer','boys tennis':'Boys Tennis','girls tennis':'Girls Tennis'};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
const clean=s=>(s||'').replace(/\s+/g,' ').trim();
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},userAgent:'Mozilla/5.0 (compatible; AuroraGreenmenAthletics/2.0; public school schedule reader)'});
const sources=[]; const sports=[]; const notices=[]; const seasonNotes=[]; const contributed={};
let previous={sports:[]};
try{previous=JSON.parse(await fs.readFile(new URL('./data.json',import.meta.url),'utf8'));}catch{}
const previousByName=new Map((previous.sports||[]).map(s=>[s.name,s]));
const failures=[];
async function readPage(url){
 if(Date.now()>DEADLINE){failures.push({url,error:'time budget reached'});return {text:'',links:[],images:[],rows:[],title:''};}
 const page=await context.newPage();
 try{
  for(let attempt=1;;attempt++){
   try{await page.goto(url,{waitUntil:'domcontentloaded',timeout:35000});break;}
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
// Football cross-check: JoeEitel.com weekly statewide scoreboards (read once, shared by the football loop below).
const joeEvents=[];{let empty=0;for(let wk=1;wk<=16&&empty<5;wk++){const url=`https://joeeitel.com/hsfoot/scoreboard/${SY.startYear}/week-${wk}`;const pg=await readPage(url);if(!/Scoreboard/i.test(pg.text||'')){empty++;continue;}empty=0;joeEvents.push(...parseJoeEitel(pg.text,SY,url,'Football'));}}
for(const name of SPORTS){
 const old=previousByName.get(name)||{};const code=codeByName[name];
 const scheduleUrl=urlByName[name]||`${ROOT}/schedule?team=all&range=season`;
 const aboutUrl=code?urlByName[name]:scheduleUrl;
 const p=code?await readPage(aboutUrl):{text:'',links:[],images:[],rows:[]};
 let mpBase,mpSchedule,mpParsed;
 for(const path of MP_PATHS[name]||[slug(name)]){
  const base=`${MAXPREPS}${path}/`;const pg=await readPage(`${base}schedule/`);
  const parsed=parseMaxPreps(pg.rows||[],pg.text||'',SY,`${base}schedule/`,name);
  if(!mpBase||!parsed.reason){mpBase=base;mpSchedule=pg;mpParsed=parsed;}
  if(!parsed.reason)break;
 }
 if(mpParsed.reason)seasonNotes.push(`${name}: MaxPreps skipped (${mpParsed.reason})`);
 // Rosters and staff are only read from MaxPreps when its schedule page confirmed the current school year.
 const seasonOnly=pg=>pageMatchesSeason(pg.text,SY,name).ok?pg:{text:'',rows:[],links:[],images:[]};
 const mpRoster=mpParsed.reason?{text:'',rows:[]}:seasonOnly(await readPage(`${mpBase}roster/`));
 const mpStaff=mpParsed.reason?{text:'',rows:[]}:seasonOnly(await readPage(`${mpBase}staff/`));
 const findLink=(terms)=>p.links.find(x=>terms.test(x.text+' '+x.href))?.href||all.links.find(x=>terms.test(x.text+' '+x.href)&&(()=>{try{return new URL(x.href).searchParams.get('sport')===code}catch{return false}})())?.href;
 const rosterUrl=findLink(/roster/i)||`${ROOT}/about?sport=${encodeURIComponent(code||'')}`;
 const staffUrl=findLink(/staff|coach/i)||`${ROOT}/about?sport=${encodeURIComponent(code||'')}`;
 const dragonRoster=rosterUrl!==aboutUrl?await readPage(rosterUrl):{text:'',rows:[]};
 const dragonStaff=staffUrl!==aboutUrl&&staffUrl!==rosterUrl?await readPage(staffUrl):{text:'',rows:[]};
 const events=eventRecords(p.text||'',name,aboutUrl,p.images,p.links);
 const dfEvents=events.map(e=>({...e,isoDate:toIso(e.dateLabel),sourceName:'DragonFly Athletics'}));
 // Second supplemental source: OhioVarsity team pages (full dates, venues, results).
 let ovParsed={events:[],reason:'not reached'},ovUrl='';
 for(const url of ohioVarsityCandidates(name)){
  const pg=await readPage(url);const parsed=parseOhioVarsity(pg.rows||[],pg.text||'',SY,url,name);
  if(!ovUrl||!parsed.reason){ovUrl=url;ovParsed=parsed;}
  if(!parsed.reason&&parsed.events.length)break;
 }
 if(ovParsed.reason)seasonNotes.push(`${name}: OhioVarsity skipped (${ovParsed.reason})`);
 // Priority order: DragonFly (official) > MaxPreps > OhioVarsity. Same game = same date + matching opponent.
 const lists=[{name:'DragonFly Athletics',events:dfEvents},{name:'MaxPreps',events:mpParsed.events},{name:'OhioVarsity',events:ovParsed.events},...(name==='Football'?[{name:'JoeEitel.com',events:joeEvents}]:[])];
 for(const l of lists)contributed[l.name]=(contributed[l.name]||0)+l.events.filter(e=>inSchoolYear(e.isoDate,SY)).length;
 const merged=mergeEvents(lists);
 // Completed games from earlier refreshes are kept if every source later drops them (this school year only).
 const earlier=(old.events||[]).map(o=>({...o,isoDate:o.isoDate||toIso(o.dateLabel),sources:o.sources||['Earlier refresh']}));
 for(const o of earlier){if(!inSchoolYear(o.isoDate,SY))continue;if(!(o.result||/final|completed|forfeit/i.test(o.status||''))&&dfEvents.length)continue;if(merged.some(m=>m.isoDate===o.isoDate&&sameOpponent(m.opponent,o.opponent)))continue;merged.push(o);}
 let finalEvents=finalizeEvents(merged,slug(name),SY);
 if(!finalEvents.length)finalEvents=finalizeEvents(earlier,slug(name),SY);
 const roster=maxprepsRoster(mpRoster.rows||[]);
 const verifiedRoster=roster.length?roster:tableRoster(dragonRoster.rows||[]);
 const staff=maxprepsStaff(mpStaff.text||'');
 const verifiedStaff=staff.length?staff:maxprepsStaff((dragonStaff.text||'')+'\n'+(p.text||''));
 const sourceLinks={schedule:scheduleUrl,about:aboutUrl,roster:rosterUrl,staff:staffUrl};
 // Individual team pages on MaxPreps are supplemental discovery links; values are not fabricated from URLs.
 const maxprepsUrl=mpBase;
 const finalRoster=verifiedRoster.length?verifiedRoster:(old.roster||[]);
 const finalStaff=verifiedStaff.length?verifiedStaff:(old.staff||[]);
 sports.push({name,code:code||null,events:finalEvents,roster:finalRoster,staff:finalStaff,seasonRecord:old.seasonRecord||null,links:{...sourceLinks,maxpreps:maxprepsUrl,maxprepsSchedule:`${mpBase}schedule/`,maxprepsRoster:`${mpBase}roster/`,maxprepsStaff:`${mpBase}staff/`,ohiovarsity:ovUrl},sources:[{name:'DragonFly Athletics',url:aboutUrl,priority:1},{name:'MaxPreps',url:maxprepsUrl,priority:2},{name:'OhioVarsity',url:ovUrl,priority:3}],dataStatus:{schedule:finalEvents.length?`${finalEvents.length} ${SY.long} events from ${[...new Set(finalEvents.flatMap(e=>e.sources||[]))].join(' + ')}`:`No ${SY.long} events published yet`,roster:roster.length?'Retrieved from MaxPreps':verifiedRoster.length?'Retrieved from DragonFly':old.roster?.length?'Retained previous source snapshot':'Not yet publicly retrieved',staff:staff.length?'Retrieved from MaxPreps':verifiedStaff.length?'Retrieved from DragonFly':old.staff?.length?'Retained previous source snapshot':'Not yet publicly retrieved'},sourceText:(p.text||'').slice(0,7000)});
}
// Include known supplemental source indexes. Data is not merged without a matching team/source record.
sources.push({name:'MaxPreps — Aurora Greenmen',url:MAXPREPS,description:'Supplemental schedules, results, replays, rosters and staff',type:'supplemental'});
sources.push({name:'OhioVarsity.com — Aurora Greenmen',url:'https://www.ohiovarsity.com/tag/aurora-football/',description:'Supplemental schedules, venues and results',type:'supplemental'});
sources.push({name:'JoeEitel.com — Ohio HS Football',url:'https://www.joeeitel.com/hsfoot/',description:'Football scores cross-check and playoff rankings',type:'supplemental'});
sources.push({name:'MileSplit — Aurora Track & Cross Country',url:'https://oh.milesplit.com/teams/9384-aurora',description:'Aurora team page: meet schedules, results, rosters (opens on the site; not read automatically)',type:'reference'});
sources.push({name:'Athletic.net — Aurora XC & Track',url:`https://www.athletic.net/team/8435/cross-country/${SY.startYear}`,description:`Aurora team pages for cross country and track & field ${SY.startYear+1} (opens on the site; not read automatically)`,type:'reference'});
sources.push({name:'Trackwrestling',url:'https://www.trackwrestling.com/',description:'Wrestling tournament brackets and bout results',type:'reference'});
sources.push({name:"Baum's Page",url:'https://www.baumspage.com/',description:'Ohio tournament entries, seeding and postseason results',type:'reference'});
sources.push({name:'SwimCloud — Aurora Swimming',url:'https://www.swimcloud.com/team/8771/',description:'Aurora team page: meets, times and rankings (opens on the site; not read automatically)',type:'reference'});
sources.push({name:'OhioHSGolf — Aurora Girls Golf',url:'https://ohiohsgolf.com/leagues-and-conferences/suburban-league/aurora-greenmen/',description:'Aurora girls golf team page and results sheet (opens on the site)',type:'reference'});
sources.push({name:'iWanamaker',url:'https://www.iwanamaker.com/',description:'Golf scoring',type:'reference'});
sources.push({name:'Ohio Scholastic Soccer Coaches Association',url:'https://www.ossca.org/',description:'Linked for cross-checking Ohio soccer schedules and results',type:'reference'});
sources.push({name:'GoFan — Aurora High School',url:'https://gofan.co/school/OH119',description:'Official event tickets',type:'tickets'});
sources.push({name:'NFHS Network',url:'https://www.nfhsnetwork.com/',description:'Live streams and replays when available',type:'streams'});
sources.push({name:'OHSAA',url:'https://www.ohsaa.org/',description:'Ohio High School Athletic Association tournament information',type:'reference'});
{const countFor={'DragonFly Athletics — All Sports':'DragonFly Athletics','MaxPreps — Aurora Greenmen':'MaxPreps','OhioVarsity.com — Aurora Greenmen':'OhioVarsity','JoeEitel.com — Ohio HS Football':'JoeEitel.com'};
 for(const src of sources){const k=countFor[src.name];if(k)src.description+=` · ${contributed[k]||0} ${SY.long} events this refresh`;}}
for(const s of sports){for(const e of s.events){const before=(previous.sports||[]).find(x=>x.name===s.name)?.events?.find(x=>x.id===e.id);if(before&&before.status!==e.status)notices.push({type:'status-change',sport:s.name,eventId:e.id,message:`${s.name}: ${e.opponent||'event'} status changed from ${before.status} to ${e.status}`,date:e.dateLabel});}}
const health={pagesFailed:failures.length,failures:failures.slice(0,12),sportsWithSchedule:sports.filter(x=>x.events.length).length,sportsWithRoster:sports.filter(x=>x.roster.length).length,sportsWithStaff:sports.filter(x=>x.staff.length).length,totalSports:sports.length};
const out={updatedAt:new Date().toISOString(),schoolYear:SY.long,seasonNotes,health,source:'DragonFly Athletics (primary), MaxPreps and OhioVarsity (cross-checked); other sources linked',sports,sources,notices,logoPolicy:{primary:'public/greenmen-logo.png',primaryDescription:'Exact image supplied by the user; no generated or substituted school marks.',opponentLogos:'Only exact image assets found in a matching event context on an official source page are retained. Unknown or unverified opponent logos are omitted.',districtLogo:'Not required; user-supplied mascot is the sole Aurora logo.'},refreshNotes:'The scheduled job reads public DragonFly pages and links. Event extraction depends on publicly rendered content. Rosters/staff/results/streams are only marked as populated when a source exposes verifiable records. Missing data remains explicitly missing; no fabricated records or logos are inserted.'};
await fs.writeFile(new URL('./data.json',import.meta.url),JSON.stringify(out,null,2));
await fs.writeFile(new URL('./source-snapshot.json',import.meta.url),JSON.stringify({updatedAt:out.updatedAt,allSportsText:all.text.slice(0,60000),sports:sports.map(s=>({name:s.name,url:s.links.about,text:s.sourceText}))},null,2));
await browser.close();
console.log(`Refreshed ${sports.length} sports; retained/retrieved ${sports.reduce((n,s)=>n+s.events.length,0)} event records; ${notices.length} status changes.`);
