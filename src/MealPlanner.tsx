import {useMemo,useState} from 'react';
import {CalendarDays,ExternalLink,Plus,Trash2} from 'lucide-react';
import type {Lang} from './data';
import {matchRecipesToPantry,recipes} from './recipeMatching';
import type {Recipe} from './recipeMatching';
import RecipeFinder from './RecipeFinder';
import type {MealType,PantryData,PlannedMeal,PlannedRecipeSnapshot} from './pantryData';
import type {PantrySyncStatus} from './usePantrySync';

type Props={
 data:PantryData;
 lang:Lang;
 syncStatus:PantrySyncStatus;
 syncError:string;
 pendingRecipe:Recipe|null;
 onPendingRecipeHandled:()=>void;
 onPlan:(date:string,mealType:MealType,recipeId:string,recipeSnapshot?:PlannedRecipeSnapshot)=>Promise<void>;
 onRemove:(id:string)=>Promise<void>;
};

const t=(lang:Lang,it:string,en:string)=>lang==='it'?it:en;
const mealTypes:MealType[]=['breakfast','lunch','dinner'];
const mealLabel=(lang:Lang,type:MealType)=>({
 breakfast:t(lang,'Colazione','Breakfast'),
 lunch:t(lang,'Pranzo','Lunch'),
 dinner:t(lang,'Cena','Dinner')
}[type]);

function localDate(date=new Date()):string{
 const year=date.getFullYear(),month=String(date.getMonth()+1).padStart(2,'0'),day=String(date.getDate()).padStart(2,'0');
 return `${year}-${month}-${day}`;
}

function weekDates(date:string):string[]{
 const selected=new Date(`${date}T12:00:00`);
 const mondayOffset=(selected.getDay()+6)%7;
 selected.setDate(selected.getDate()-mondayOffset);
 return Array.from({length:7},(_,index)=>{
  const day=new Date(selected);
  day.setDate(selected.getDate()+index);
  return localDate(day);
 });
}

function formatDate(date:string,lang:Lang,options:Intl.DateTimeFormatOptions):string{
 return new Intl.DateTimeFormat(lang==='it'?'it-IT':'en-GB',options).format(new Date(`${date}T12:00:00`));
}

function plannedRecipe(meal:PlannedMeal,lang:Lang){
 const recipe=recipes.find(item=>item.id===meal.recipeId);
 if(recipe)return {name:recipe.name[lang==='it'?0:1],emoji:recipe.emoji};
 return meal.recipeSnapshot?{name:meal.recipeSnapshot.name,emoji:meal.recipeSnapshot.emoji,sourceUrl:meal.recipeSnapshot.sourceUrl}:null;
}

export default function MealPlanner({data,lang,syncStatus,syncError,pendingRecipe,onPendingRecipeHandled,onPlan,onRemove}:Props){
 const [selectedDate,setSelectedDate]=useState(localDate);
 const [selectedType,setSelectedType]=useState<MealType>('dinner');
 const [busy,setBusy]=useState(false);
 const [pickerOpen,setPickerOpen]=useState(false);
 const [pickerRecipeId,setPickerRecipeId]=useState('');
 const ready=syncStatus==='ready';
 const week=useMemo(()=>weekDates(selectedDate),[selectedDate]);
 const visibleMeals=data.plannedMeals.filter(meal=>!meal.deletedAt&&week.includes(meal.date));
 const selectedMeal=visibleMeals.find(meal=>meal.date===selectedDate&&meal.mealType===selectedType);
 const creatableRecipes=useMemo(()=>matchRecipesToPantry(recipes,data.items,true).filter(match=>match.matchPercent===100),[data.items]);

 async function save(recipe:Recipe,date=selectedDate,type=selectedType){
  if(!ready||busy)return;
  setBusy(true);
  const recipeSnapshot=recipe.sourceUrl?{
   name:recipe.name[lang==='it'?0:1],
   emoji:recipe.emoji,
   sourceUrl:recipe.sourceUrl
  }:undefined;
  try{await onPlan(date,type,recipe.id,recipeSnapshot);}
  finally{setBusy(false);}
 }

 async function savePendingRecipe(){
  if(!pendingRecipe)return;
  await save(pendingRecipe);
  onPendingRecipeHandled();
 }

 function openRecipePicker(date:string,type:MealType){
  setSelectedDate(date);
  setSelectedType(type);
  setPickerOpen(true);
  setPickerRecipeId(creatableRecipes[0]?.recipe.id??'');
 }

 async function addFromPicker(){
  const recipe=creatableRecipes.find(match=>match.recipe.id===pickerRecipeId)?.recipe;
  if(!recipe)return;
  await save(recipe);
  setPickerOpen(false);
 }

 function shiftWeek(amount:number){
  const date=new Date(`${selectedDate}T12:00:00`);
  date.setDate(date.getDate()+amount*7);
  setSelectedDate(localDate(date));
 }

 return <div className="meal-planner">
  <section className="panel planner-controls">
   <div className="planner-control">
    <label htmlFor="planner-date">{t(lang,'Scegli il giorno','Choose a date')}</label>
    <input id="planner-date" type="date" value={selectedDate} onChange={event=>setSelectedDate(event.target.value)} disabled={!ready}/>
   </div>
   <fieldset className="planner-meal-types">
    <legend>{t(lang,'Tipo di pasto','Meal')}</legend>
    <div className="pills">{mealTypes.map(type=><button type="button" key={type} className={selectedType===type?'active':''} aria-pressed={selectedType===type} onClick={()=>setSelectedType(type)}>{mealLabel(lang,type)}</button>)}</div>
   </fieldset>
  </section>

  {pickerOpen&&<section className="panel meal-recipe-picker">
   <div className="meal-recipe-picker-head">
    <div><small>{t(lang,'Ricetta da aggiungere','Recipe to add')}</small><h2>{formatDate(selectedDate,lang,{day:'numeric',month:'short'})} · {mealLabel(lang,selectedType)}</h2></div>
    <button className="icon-button" type="button" aria-label={t(lang,'Chiudi','Close')} onClick={()=>setPickerOpen(false)}>×</button>
   </div>
   {creatableRecipes.length?<div className="meal-recipe-picker-controls">
    <label htmlFor="meal-recipe-select">{t(lang,'Cosa vuoi creare?','What do you want to create?')}</label>
    <select id="meal-recipe-select" value={pickerRecipeId} onChange={event=>setPickerRecipeId(event.currentTarget.value)}>
     {creatableRecipes.map(({recipe,matchedIngredients})=><option key={recipe.id} value={recipe.id}>
      {recipe.name[lang==='it'?0:1]} · {matchedIngredients.length}/{recipe.ingredients.length} {t(lang,'ingredienti','ingredients')}
     </option>)}
    </select>
    <button className="primary" type="button" disabled={!ready||busy||!pickerRecipeId} onClick={()=>void addFromPicker()}><Plus size={16}/>{t(lang,'Aggiungi al piano','Add to plan')}</button>
   </div>:<div className="notice">{t(lang,'Non hai ancora tutti gli ingredienti per creare una ricetta. Aggiungi alimenti alla dispensa.','You do not have all the ingredients needed for a recipe yet. Add food to your pantry.')}</div>}
  </section>}

  {!ready&&<p role="status" className="muted">{syncStatus==='loading'?t(lang,'Caricamento dei dati…','Loading your data…'):t(lang,'Risolvi prima la sincronizzazione della dispensa per modificare il piano.','Resolve pantry sync before editing your plan.')}</p>}
  {syncError&&<div className="off-alert" role="alert">{t(lang,'Sincronizzazione non riuscita: ','Sync failed: ')}{syncError}</div>}
  {pendingRecipe&&<section className="panel pending-plan">
   <div><small>{t(lang,'Ricetta selezionata','Selected recipe')}</small><h2>{pendingRecipe.name[lang==='it'?0:1]}</h2><p>{formatDate(selectedDate,lang,{day:'numeric',month:'short'})} · {mealLabel(lang,selectedType)}</p></div>
   <div className="pending-plan-actions">
    <button className="primary" type="button" disabled={!ready||busy} onClick={()=>void savePendingRecipe()}>{selectedMeal?t(lang,'Sostituisci pasto','Replace meal'):t(lang,'Aggiungi al piano','Add to plan')}</button>
    <button className="off-secondary" type="button" onClick={onPendingRecipeHandled}>{t(lang,'Annulla','Cancel')}</button>
   </div>
  </section>}

  <section className="planner-week">
   <div className="section-head">
    <h2><CalendarDays size={20}/>{t(lang,'Il tuo piano settimanale','Your weekly plan')}</h2>
    <div className="planner-week-nav">
     <button className="off-secondary" type="button" onClick={()=>shiftWeek(-1)} aria-label={t(lang,'Settimana precedente','Previous week')}>‹</button>
     <span>{formatDate(week[0],lang,{day:'numeric',month:'short'})} – {formatDate(week[6],lang,{day:'numeric',month:'short',year:'numeric'})}</span>
     <button className="off-secondary" type="button" onClick={()=>shiftWeek(1)} aria-label={t(lang,'Settimana successiva','Next week')}>›</button>
    </div>
   </div>
   <div className="planner-week-grid">{week.map(date=>{
    const meals=visibleMeals.filter(meal=>meal.date===date);
    return <article className={'panel planner-day '+(selectedDate===date?'selected':'')} key={date}>
     <button className="planner-day-date" type="button" onClick={()=>setSelectedDate(date)} aria-pressed={selectedDate===date}>
      <strong>{formatDate(date,lang,{weekday:'short'})}</strong><span>{formatDate(date,lang,{day:'numeric',month:'short'})}</span>
     </button>
     {mealTypes.map(type=>{
      const meal=meals.find(entry=>entry.mealType===type);
      const recipe=meal?plannedRecipe(meal,lang):undefined;
      return <div className="planner-slot" key={type}>
       <small>{mealLabel(lang,type)}</small>
       {meal&&recipe?<div className="planned-meal"><span>{recipe.emoji} {recipe.name}</span>{recipe.sourceUrl&&<a className="planner-source-link" href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={t(lang,'Apri ricetta originale','Open original recipe')}><ExternalLink size={13}/></a>}<button type="button" className="icon-button" disabled={!ready||busy} aria-label={`${t(lang,'Rimuovi','Remove')} ${recipe.name}`} onClick={()=>void onRemove(meal.id)}><Trash2 size={15}/></button></div>:<button type="button" className="planner-empty-slot" onClick={()=>openRecipePicker(date,type)}>{t(lang,'Aggiungi pasto','Add meal')} <Plus size={14}/></button>}
      </div>;
     })}
    </article>;
   })}</div>
  </section>

 </div>;
}
