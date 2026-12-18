import {useEffect,useMemo,useState} from 'react';
import {Check,Clock,ExternalLink,LoaderCircle,Search} from 'lucide-react';
import type {Lang} from './data';
import {ingredientName,matchRecipesToPantry,recipes,pantryIngredientMissingText,pantryIngredientAmountText,pantryIngredientMissingQuantityText} from './recipeMatching';
import type {Recipe} from './recipeMatching';
import {searchExternalRecipes} from './recipeSearch';
import type {PantryData} from './pantryData';
import type {ShoppingListInput} from './pantryData';

type Props={
 data:Pick<PantryData,'items'|'preferPantryIngredients'>;
 lang:Lang;
 initialQuery?:string;
 actionLabel:string;
 canPlan:boolean;
 onPlan:(recipe:Recipe)=>void;
 onAddToShopping:(entries:ShoppingListInput[])=>Promise<void>;
};
const t=(lang:Lang,it:string,en:string)=>lang==='it'?it:en;

function normalizeText(value:string):string{
 return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().trim();
}

export default function RecipeFinder({data,lang,initialQuery='',actionLabel,canPlan,onPlan,onAddToShopping}:Props){
 const [query,setQuery]=useState(initialQuery);
 const [onlineRecipes,setOnlineRecipes]=useState<Recipe[]>([]);
 const [searchStatus,setSearchStatus]=useState<'idle'|'loading'|'ready'|'error'>('idle');
 const [searchError,setSearchError]=useState('');
 const catalog=useMemo(()=>{
  const knownNames=new Set(recipes.map(recipe=>normalizeText(recipe.name[0])));
  return [...recipes,...onlineRecipes.filter(recipe=>!knownNames.has(normalizeText(recipe.name[0])))];
 },[onlineRecipes]);
 const matches=useMemo(()=>{
  const term=normalizeText(query);
  return matchRecipesToPantry(catalog,data.items,data.preferPantryIngredients).filter(({recipe})=>
    !term||recipe.id.startsWith('themealdb-')||recipe.name.some(name=>normalizeText(name).includes(term))||recipe.ingredients.some(item=>item.name.some(name=>normalizeText(name).includes(term)))
  );
 },[catalog,data.items,data.preferPantryIngredients,query]);

 useEffect(()=>{
  const term=query.trim();
  setSearchError('');
  setOnlineRecipes([]);
  if(term.length<2){setSearchStatus('idle');return;}
  const controller=new AbortController();
  setSearchStatus('loading');
  const timeout=window.setTimeout(()=>{
   void searchExternalRecipes(term,controller.signal).then(result=>{
    if(controller.signal.aborted)return;
    setOnlineRecipes(result);setSearchStatus('ready');
   }).catch(error=>{
    if(controller.signal.aborted)return;
    setSearchStatus('error');
    setSearchError(error instanceof Error?error.message:t(lang,'Ricerca online non disponibile al momento.','Online recipe search is currently unavailable.'));
   });
  },350);
  return ()=>{window.clearTimeout(timeout);controller.abort();};
 },[query,lang]);

 return <section className="recipe-finder">
  <label className="search recipe-search">
   <Search size={20}/>
   <input aria-label={t(lang,'Cerca altre ricette','Search more recipes')} type="search" value={query} onChange={event=>setQuery(event.currentTarget.value)} placeholder={t(lang,'Cerca per nome ricetta…','Search by recipe name…')} maxLength={80}/>
   {searchStatus==='loading'&&<LoaderCircle className="recipe-search-loading" size={18}/>}
  </label>
  <small className="recipe-search-attribution">{t(lang,'La ricerca online usa TheMealDB. Il testo cercato viene inviato al servizio; la corrispondenza con la dispensa avviene solo qui.','Online search uses TheMealDB. Your search text is sent to the service; pantry matching happens only here.')}</small>
  {!data.items.length&&<div className="notice">{t(lang,'Aggiungi alimenti alla dispensa per ordinare i suggerimenti in base a ciò che hai.','Add food to your pantry to rank suggestions by what you have.')}</div>}
  {searchError&&<div className="off-alert" role="alert">{searchError}</div>}
  {searchStatus==='ready'&&query.trim().length>=2&&!onlineRecipes.length&&<p className="muted">{t(lang,'Nessun risultato online per questa ricerca.','No online results for this search.')}</p>}
  {!matches.length&&<p className="muted">{t(lang,'Nessuna ricetta corrisponde. Prova un altro nome.','No recipes match. Try another name.')}</p>}
  <div className="recipe-grid">{matches.map(({recipe,matchedIngredients,missingIngredients,matchPercent})=><article className="panel suggestion-card" key={recipe.id}>
   <div className={`recipe-art ${recipe.theme}`}><span>{recipe.emoji}</span><span className="art-ring"/></div>
   <div className="suggestion-content">
    <div className="suggestion-title"><h3>{recipe.name[lang==='it'?0:1]}</h3><span className="match-score">{matchPercent}%</span></div>
    <small className="suggestion-time">{recipe.time!==null?<><Clock size={14}/>{recipe.time} {t(lang,'minuti','min')}</>:t(lang,'Tempo non indicato','Time not listed')}</small>
    {recipe.sourceUrl&&<a className="recipe-source" href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer">{t(lang,'Fonte: ','Source: ')}{recipe.sourceLabel??'TheMealDB'} <ExternalLink size={13}/></a>}
    <div className="ingredient-groups">
     <div><small>{t(lang,'In dispensa','In your pantry')} ({matchedIngredients.length})</small><div className="ingredient-chips">{matchedIngredients.map((ingredient,index)=>{
      const required=ingredient.amount?.[lang==='it'?0:1];
      const available=pantryIngredientAmountText(data.items,ingredient,lang);
      return <span className="ingredient-chip available" key={`${recipe.id}-have-${index}`}><Check size={13}/>{ingredientName(ingredient,lang)}{required&&` · ${required}`}{available&&` · ${t(lang,'hai','you have')} ${available}`}</span>;
     })}
      {!matchedIngredients.length&&<span className="muted">{t(lang,'Nessuno ancora','None yet')}</span>}
     </div></div>
     <div><small>{t(lang,'Da aggiungere','Missing')} ({missingIngredients.length})</small><div className="ingredient-chips">{missingIngredients.map((ingredient,index)=>{
      const required=ingredient.amount?.[lang==='it'?0:1];
      const missing=pantryIngredientMissingText(data.items,ingredient,lang);
      return <span className="ingredient-chip missing" key={`${recipe.id}-need-${index}`}>
       {ingredientName(ingredient,lang)}{required&&` · ${required}`}{missing&&` · ${missing}`}
      </span>;
     })}
      {!missingIngredients.length&&<span className="muted">{t(lang,'Hai tutto!','You have everything!')}</span>}
     </div></div>
    </div>
    {missingIngredients.length>0&&<button className="off-secondary shopping-add-recipe" type="button" onClick={()=>void onAddToShopping(missingIngredients.map(ingredient=>({
      name:ingredientName(ingredient,lang),
      quantity:pantryIngredientMissingQuantityText(data.items,ingredient)??ingredient.amount?.[lang==='it'?0:1]??'',
      recipeId:recipe.id
    })))}>
      {t(lang,'Aggiungi mancanti alla spesa','Add missing items to shopping list')}
    </button>}
    <button className="primary plan-recipe-button" type="button" disabled={!canPlan} onClick={()=>onPlan(recipe)}>{actionLabel}</button>
   </div>
  </article>)}</div>
 </section>;
}
