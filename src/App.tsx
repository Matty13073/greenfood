import {useEffect,useState} from 'react';
import {House,ScanBarcode,Apple,Refrigerator,ChefHat,ShoppingBasket,CalendarDays,Leaf,Trophy,UserRound,Menu,X,ArrowRight,Clock,Globe,ChevronRight,Info,LayoutGrid} from 'lucide-react';
import {foods,tr,type Lang,type Pair} from './data';
import {matchRecipesToPantry,recipes} from './recipeMatching';
import type {Recipe} from './recipeMatching';
import {LiveScanner, FoodExplorer} from './LiveFood';
import AccountPanel from './AccountPanel';
import SyncedPantry from './SyncedPantry';
import PantryConflict from './PantryConflict';
import MealPlanner from './MealPlanner';
import RecipeFinder from './RecipeFinder';
import ShoppingList from './ShoppingList';
import {usePantrySync} from './usePantrySync';
import type {GoogleSession} from './googleDrive';
const nav = [
 {id:'home',label:['Home','Home'],icon:House}, {id:'scanner',label:['Scanner','Scanner'],icon:ScanBarcode}, {id:'foods',label:['Esplora alimenti','Explore foods'],icon:Apple}, {id:'pantry',label:['La mia dispensa','My pantry'],icon:Refrigerator}, {id:'recipes',label:['Ricette','Recipes'],icon:ChefHat}, {id:'shopping',label:['Lista della spesa','Shopping list'],icon:ShoppingBasket}, {id:'planner',label:['Pianificazione pasti','Meal planner'],icon:CalendarDays}, {id:'impact',label:['Il mio impatto','My impact'],icon:Leaf}, {id:'challenge',label:['Green Challenge','Green Challenge'],icon:Trophy}, {id:'profile',label:['Profilo','Profile'],icon:UserRound}
] as const;
type Page = typeof nav[number]['id'];
const readPage = ():Page => {const id=window.location.hash.slice(1);return nav.some(n=>n.id===id)?id as Page:'home'};
const initialLang = ():Lang => {try{return localStorage.getItem('greenfood-language')==='en'?'en':'it'}catch{return 'it'}};
function rescueEventsCountForMonth(events:{occurredAt:number;kind:'rescued'|'wasted'}[],year:number,month:number,kind:'rescued'|'wasted'):number{
 return events.filter(event=>{const date=new Date(event.occurredAt);return event.kind===kind&&date.getFullYear()===year&&date.getMonth()===month}).length;
}
export default function App(){
 const [lang,setLang]=useState<Lang>(initialLang), [page,setPage]=useState<Page>(readPage),[menu,setMenu]=useState(false),[selected,setSelected]=useState<string|null>(null),[board,setBoard]=useState('general'),[pendingRecipe,setPendingRecipe]=useState<Recipe|null>(null),[account,setAccount]=useState<GoogleSession|null>(null);
 const pantry=usePantrySync(account);
 const rescuedEvents=pantry.data.foodEvents?.filter(event=>event.kind==='rescued')??[];
 const wastedEvents=pantry.data.foodEvents?.filter(event=>event.kind==='wasted')??[];
 const greenPoints=rescuedEvents.length*10-wastedEvents.length*5;
 const expiringItems=pantry.data.items.filter(item=>{
  if(!item.expiryDate)return false;
  const expiry=new Date(`${item.expiryDate}T12:00:00`);
  const days=Math.ceil((expiry.getTime()-Date.now())/(24*60*60*1000));
  return days>=0&&days<=2;
 });
 const plannedCount=pantry.data.plannedMeals.filter(meal=>!meal.deletedAt).length;
 const monthlyImpact=Array.from({length:6},(_,index)=>{
  const date=new Date();date.setDate(1);date.setMonth(date.getMonth()-(5-index));
  const year=date.getFullYear(),month=date.getMonth();
  const rescued=rescueEventsCountForMonth(pantry.data.foodEvents??[],year,month,'rescued');
  const wasted=rescueEventsCountForMonth(pantry.data.foodEvents??[],year,month,'wasted');
  return {year,month,rescued,wasted};
 });
 const t=(it:string,en:string)=>lang==='it'?it:en;
 useEffect(()=>{const onHash=()=>{setPage(readPage());setMenu(false);setSelected(null);window.scrollTo(0,0)};window.addEventListener('hashchange',onHash);return()=>window.removeEventListener('hashchange',onHash)},[]);
 useEffect(()=>{document.documentElement.lang=lang;try{localStorage.setItem('greenfood-language',lang)}catch{/* optional */}},[lang]);
 function go(p:Page){if(page===p){setMenu(false);window.scrollTo(0,0)}else window.location.hash=p;}
 const label=(p:Page)=>tr(nav.find(n=>n.id===p)!.label,lang);
 const button=(p:Page,txt?:string)=><button className="primary" onClick={()=>go(p)}>{txt??label(p)}<ArrowRight size={17}/></button>;
 const note=(it:string,en:string)=><div className="notice"><Info size={19}/><span>{t(it,en)}</span></div>;
 const future=(version:string)=><span className="tag">{t('Previsto in','Planned for')} {version}</span>;
 const heading=(title:string,description:string)=><div className="page-heading"><h1>{title}</h1><p>{description}</p></div>;
 const foodRows=(items:typeof pantry.data.items)=> <div className="food-list">{items.map(f=>{
  const expiry=f.expiryDate?new Date(`${f.expiryDate}T12:00:00`):null;
  const days=expiry?Math.ceil((expiry.getTime()-Date.now())/(24*60*60*1000)):null;
  return <div className="food-row" key={f.id}><span className="food-icon">🥬</span><div className="grow"><strong>{f.name}</strong><small>{f.quantity}</small></div>{days!==null&&<span className={'expiry '+(days<=2?'urgent':days<=7?'soon':'fresh')}>{days>=0?`${days} ${t('gg','days')}`:t('Scaduto','Expired')}</span>}</div>;
 })}{items.length===0&&<p className="muted">{t('Nessun alimento trovato.','No foods found.')}</p>}</div>;
 const recipeMatches=matchRecipesToPantry(recipes,pantry.data.items,pantry.data.preferPantryIngredients);
 const recipeCards=()=> <div className="recipe-grid">{recipeMatches.map(({recipe,matchPercent,matchedIngredients})=><button className="recipe-card" key={recipe.id} onClick={()=>{if(page!=='recipes'){go('recipes')}else setSelected(selected===recipe.id?null:recipe.id)}}><div className={'recipe-art '+recipe.theme}><span>{recipe.emoji}</span><span className="art-ring"/></div><div className="recipe-body"><strong>{tr(recipe.name,lang)}</strong><small><Clock size={14}/> {recipe.time} min · {matchedIngredients.length} {t('ingredienti in dispensa','pantry ingredients')}</small><div className="match"><span>{matchPercent}% {t('ingredienti disponibili','ingredients available')}</span><ChevronRight size={16}/></div></div></button>)}</div>;
 const cards=[
  {p:'pantry' as Page,icon:Refrigerator,num:String(pantry.data.items.length),sub:t('alimenti in dispensa','foods in pantry')},
  {p:'pantry' as Page,icon:Clock,num:String(expiringItems.length),sub:t('in scadenza entro 2 giorni','expiring within 2 days')},
  {p:'planner' as Page,icon:ChefHat,num:String(plannedCount),sub:t('pasti pianificati','planned meals')},
  {p:'impact' as Page,icon:Leaf,num:String(Math.max(0,greenPoints)),sub:'Green Points'}
 ];
 const sections:Record<string,{icon:typeof House,desc:Pair,version:string}>={};
 return <div className="app-shell"><aside className={'sidebar '+(menu?'open':'')}><button className="brand" onClick={()=>go('home')}><img src="/logo.svg" alt=""/><span>GreenFood<small>Eat smart. Waste less.</small></span></button><div className="nav-caption">{t('ESPLORA','EXPLORE')}</div><nav aria-label={t('Navigazione principale','Main navigation')}>{nav.map(n=><button key={n.id} className={'nav-link '+(page===n.id?'active':'')} aria-current={page===n.id?'page':undefined} onClick={()=>go(n.id)}><n.icon size={19}/><span>{tr(n.label,lang)}</span></button>)} </nav> <div className="sidebar-foot"><Leaf size={17}/><span>GreenFood · V5.0<br/>{t('Scanner, dispensa, ricette e impatto reale','Scanner, pantry, recipes and real impact')}</span></div></aside>{menu&&<button className="overlay" aria-label={t('Chiudi menu','Close menu')} onClick={()=>setMenu(false)}/>}
 <div className="main-shell"><header><div className="header-left"><button className="icon-button mobile-menu" onClick={()=>setMenu(!menu)} aria-label={t('Menu','Menu')} aria-expanded={menu}>{menu?<X/>:<Menu/>}</button><img className="mobile-logo" src="/logo.svg" alt=""/><strong className="breadcrumb">{label(page)}</strong></div><div className="header-right"><div className="language" aria-label={t('Lingua','Language')}><Globe size={16}/>{(['it','en'] as const).map(l=><button key={l} className={lang===l?'chosen':''} aria-pressed={lang===l} onClick={()=>setLang(l)}>{l.toUpperCase()}</button>)}</div><button className="icon-button account" onClick={()=>go('profile')} aria-label={label('profile')}><UserRound size={20}/></button></div></header>
 <main><div className="demo-label"><span className="dot"/>{t('V5.0 · Dati reali di dispensa, sprechi e impatto','V5.0 · Real pantry, waste and impact data')}</div>
 {page==='home'&&<>{heading(t('La tua cucina sostenibile','Your sustainable kitchen'),t('Piccole azioni quotidiane, grandi cambiamenti.','Small daily actions, big changes.'))}<section className="hero"><div className="hero-copy"><span className="hero-kicker"><Leaf size={16}/> ZERO WASTE, MORE TASTE</span><h2>{t('Dai valore al cibo che hai già.','Make the most of the food you have.')}</h2><p>{t('Scansiona, organizza e cucina. Insieme riduciamo gli sprechi, un alimento alla volta.','Scan, organize and cook. Together we reduce waste, one food at a time.')}</p><button className="hero-button" onClick={()=>go('scanner')}><ScanBarcode size={21}/>{t('Scansiona un alimento','Scan a product')}<ArrowRight size={18}/></button></div><div className="hero-art" aria-hidden="true"><div className="orbit o1"/><div className="orbit o2"/><div className="plate"><span>🥑</span><span>🍅</span><span>🥬</span><span>🍋</span><span>🥕</span></div><span className="floating f1">✦</span><span className="floating f2">✧</span></div></section><div className="stats">{cards.map((c,i)=><button key={i} className="stat" onClick={()=>go(c.p)}><c.icon size={22}/><strong>{c.num}</strong><small>{c.sub}</small></button>)}</div><section className="panel"><div className="section-head"><h2>{t('Da consumare prima','Use these first')}</h2><button className="text-button" onClick={()=>go('pantry')}>{t('Vedi dispensa','View pantry')}<ArrowRight size={16}/></button> </div>{foodRows(expiringItems.length?expiringItems.slice(0,3):pantry.data.items.slice(0,3))}</section><section><div className="section-head"><h2>{t('Ispirazione antispreco','Zero-waste inspiration')}</h2><button className="text-button" onClick={()=>go('recipes')}>{t('Tutte le ricette','All recipes')}<ArrowRight size={16}/></button></div>{recipeCards()}</section></>}
 {page==='scanner'&&<>{heading(t('Scansiona un alimento','Scan a product'),t('Riconosci un prodotto e scopri i suoi valori nutrizionali.','Identify a product and discover its nutrition facts.'))}<LiveScanner lang={lang}/>{button('foods',t('Cerca per nome','Search by name'))}</>}
 {page==='foods'&&<>{heading(label(page),t('Cerca prodotti reali nel database mondiale.','Find real products in the global database.'))}<FoodExplorer lang={lang}/>{button('scanner',t('Vai allo scanner','Go to scanner'))}</>}
 {pantry.conflict&&<PantryConflict conflict={pantry.conflict} lang={lang} busy={pantry.resolving} error={pantry.error} onResolve={choice=>void pantry.resolveConflict(choice)}/>}
 {page==='pantry'&&<>{heading(label(page),t('Organizza gli alimenti e controlla le scadenze.','Organize food and track expiry dates.'))}<SyncedPantry accountEmail={account?.email??null} data={pantry.data} lang={lang} syncStatus={pantry.status} syncError={pantry.error} onAdd={pantry.addItem} onRemove={pantry.removeItem} onRecordAction={pantry.recordFoodAction}/>{button('scanner',t('Vai allo scanner','Go to scanner'))}</>}
 {page==='profile'&&<>{heading(label(page),t('Accedi per sincronizzare la tua dispensa.','Sign in to sync your pantry.'))}<AccountPanel account={account} lang={lang} syncStatus={pantry.status} syncError={pantry.error} expiryReminders={pantry.data.expiryReminders} onSignIn={setAccount} onSignOut={()=>setAccount(null)} onReminderChange={pantry.setExpiryReminders}/></>}
 {page==='shopping'&&<>{heading(label(page),t('Compra solo ciò che serve alle ricette e tieni traccia degli acquisti.','Buy only what recipes need and track purchases.'))}<ShoppingList items={pantry.data.shoppingItems??[]} lang={lang} syncStatus={pantry.status} syncError={pantry.error} onAdd={pantry.addToShopping} onToggle={pantry.toggleShopping} onRemove={pantry.removeShopping} onClearChecked={pantry.clearCheckedShopping}/></>}
 {page==='recipes'&&<>{heading(label(page),t('Ricette ordinate per ingredienti già in dispensa. Cerca altre idee e controlla cosa ti manca.','Recipes ranked by ingredients already in your pantry. Search for more ideas and see what is missing.'))}<RecipeFinder data={pantry.data} lang={lang} actionLabel={t('Pianifica questa ricetta','Plan this recipe')} canPlan={pantry.status==='ready'} onPlan={recipe=>{setPendingRecipe(recipe);go('planner')}} onAddToShopping={pantry.addToShopping}/></>}
 {page==='planner'&&<>{heading(label(page),t('Pianifica colazione, pranzo e cena usando prima ciò che hai in dispensa.','Plan breakfast, lunch and dinner, starting with what is already in your pantry.'))}<MealPlanner data={pantry.data} lang={lang} syncStatus={pantry.status} syncError={pantry.error} pendingRecipe={pendingRecipe} onPendingRecipeHandled={()=>setPendingRecipe(null)} onPlan={pantry.planMeal} onRemove={pantry.removeMeal}/></>}
 {page==='impact'&&<>{heading(label(page),t('Misura il valore delle tue abitudini.','Measure the value of your habits.'))}<div className="stats">{[[String(rescuedEvents.length),t('Alimenti consumati','Foods consumed')],[String(wastedEvents.length),t('Alimenti andati a male','Foods wasted')],[String(plannedCount),t('Pasti pianificati','Meals planned')],[String(Math.max(0,greenPoints)),'Green Points']].map(([v,n])=><div className="stat" key={n}><Leaf/><strong>{v}</strong><small>{n}</small></div>)}</div><div className="panel"><h2>{t('Sprechi mensili','Monthly waste')}</h2><div className="bars">{monthlyImpact.map((item,index)=><div key={index}><span>{item.wasted} {t('alimenti','foods')}</span><div style={{height:`${Math.max(8,item.wasted*28)}px`}}/><small>{new Intl.DateTimeFormat(lang==='it'?'it-IT':'en-GB',{month:'short'}).format(new Date(item.year,item.month,1))}</small></div>)}</div></div>{wastedEvents.length===0&&note('Nessun alimento è stato registrato come andato a male.','No food has been recorded as wasted.')}</>}
 {page==='challenge'&&<>{heading('Green Challenge',t('Trasforma le buone abitudini in risultati.','Turn good habits into results.'))}<div className="catalog">{[[t('Alimenti salvati','Foods rescued'),rescuedEvents.length,Math.max(1,rescuedEvents.length)],[t('Sprechi evitati','Waste avoided'),Math.max(0,rescuedEvents.length-wastedEvents.length),Math.max(1,rescuedEvents.length-wastedEvents.length)],[t('Pasti pianificati','Meals planned'),plannedCount,Math.max(1,plannedCount)]].map(([n,v,m])=><div className="panel" key={n}><Trophy color="#438754"/><h3>{n}</h3><progress value={Number(v)} max={Number(m)}/><small>{v} {t('punti','points')}</small></div>)}</div><div className="panel"><h2>{t('La tua classifica personale','Your personal ranking')}</h2><div className="personal-rank"><Trophy size={32}/><div><strong>{Math.max(0,greenPoints)} Green Points</strong><small>{t('Posizione personale: aggiornata dalle tue azioni registrate.','Personal rank: updated from your recorded actions.')}</small></div></div><p>{t('Questa classifica è reale e privata: usa solo i dati di questa dispensa. Non vengono mostrati utenti fittizi.','This ranking is real and private: it uses only this pantry data. No fake users are shown.')}</p></div></>}
 {sections[page]&&(()=>{const s=sections[page];return <>{heading(label(page),tr(s.desc,lang))}<div className="panel empty"><s.icon size={60} strokeWidth={1.2}/>{future(s.version)}<p>{t('Questa sezione è predisposta per una versione successiva.','This section is prepared for a later version.')}</p>{button('home',t('Torna alla home','Back to home'))}</div></>})()}
 <footer>GreenFood · Eat smart. Waste less. <span>V5.0 · {t('Dati reali','Real data')}</span></footer></main></div>
 <nav className="bottom-nav" aria-label={t('Navigazione rapida','Quick navigation')}>{(['home','pantry','scanner','recipes','impact'] as Page[]).map(id=>{const n=nav.find(x=>x.id===id)!;return <button key={id} className={page===id?'active':''} aria-current={page===id?'page':undefined} onClick={()=>go(id)}><n.icon size={23}/><span>{id==='pantry'?t('Dispensa','Pantry'):id==='impact'?t('Impatto','Impact'):label(id)}</span></button>})}<button className={menu?'active':''} onClick={()=>setMenu(!menu)}><LayoutGrid size={23}/><span>{t('Altro','More')}</span></button></nav></div>
}
