export type PantryItem={id:string;name:string;quantity:string;expiryDate:string};
export type ShoppingItem={id:string;name:string;quantity:string;checked:boolean;recipeIds:string[];updatedAt:number};
export type ShoppingListInput={name:string;quantity:string;recipeId:string};
export type FoodEventKind='rescued'|'wasted';
export type FoodEvent={id:string;name:string;quantity:string;kind:FoodEventKind;occurredAt:number};
export type MealType='breakfast'|'lunch'|'dinner';
export type PlannedRecipeSnapshot={name:string;emoji:string;sourceUrl?:string};
export type PlannedMeal={id:string;date:string;mealType:MealType;recipeId:string;updatedAt:number;deletedAt?:number;recipeSnapshot?:PlannedRecipeSnapshot};
export type PantryData={
 version:1;
 items:PantryItem[];
 expiryReminders:boolean;
 expiryRemindersUpdatedAt?:number;
 plannedMeals:PlannedMeal[];
 preferPantryIngredients:boolean;
 recipePreferencesUpdatedAt:number;
 shoppingItems:ShoppingItem[];
 foodEvents:FoodEvent[];
};

export const ANONYMOUS_PANTRY_KEY='greenfood-v2-pantry';
const emptyPantry=():PantryData=>({version:1,items:[],expiryReminders:false,expiryRemindersUpdatedAt:0,plannedMeals:[],preferPantryIngredients:true,recipePreferencesUpdatedAt:0,shoppingItems:[],foodEvents:[]});

export function normalizePantryData(value:unknown):PantryData{
 if(!value||typeof value!=='object')throw new Error('Pantry data is not a valid object.');
 const candidate=value as Record<string,unknown>;
 if(candidate.version!==1||!Array.isArray(candidate.items)||typeof candidate.expiryReminders!=='boolean')throw new Error('Pantry data has an unsupported format.');
 const expiryRemindersUpdatedAt=candidate.expiryRemindersUpdatedAt??0;
 if(typeof expiryRemindersUpdatedAt!=='number'||!Number.isFinite(expiryRemindersUpdatedAt)||expiryRemindersUpdatedAt<0)throw new Error('Pantry data has an unsupported format.');
 const preferPantryIngredients=candidate.preferPantryIngredients??true;
 const recipePreferencesUpdatedAt=candidate.recipePreferencesUpdatedAt??0;
 const shoppingItemsRaw=candidate.shoppingItems??[];
 if(!Array.isArray(shoppingItemsRaw))throw new Error('Pantry data contains an invalid shopping list.');
 const shoppingItems=shoppingItemsRaw.map((entry):ShoppingItem=>{
  if(!entry||typeof entry!=='object')throw new Error('Pantry data contains an invalid shopping item.');
  const item=entry as Record<string,unknown>;
  if(typeof item.id!=='string'||typeof item.name!=='string'||typeof item.quantity!=='string'||typeof item.checked!=='boolean'||typeof item.updatedAt!=='number'||!Array.isArray(item.recipeIds))throw new Error('Pantry data contains an invalid shopping item.');
  return {id:item.id,name:item.name,quantity:item.quantity,checked:item.checked,updatedAt:item.updatedAt,recipeIds:item.recipeIds.filter((id):id is string=>typeof id==='string')};
 });
  const foodEventsRaw=candidate.foodEvents??[];
  if(!Array.isArray(foodEventsRaw))throw new Error('Pantry data contains an invalid food impact history.');
  const foodEvents=foodEventsRaw.map((entry):FoodEvent=>{
   if(!entry||typeof entry!=='object')throw new Error('Pantry data contains an invalid food impact event.');
   const item=entry as Record<string,unknown>;
   if(typeof item.id!=='string'||typeof item.name!=='string'||typeof item.quantity!=='string'||(item.kind!=='rescued'&&item.kind!=='wasted')||typeof item.occurredAt!=='number')throw new Error('Pantry data contains an invalid food impact event.');
   return {id:item.id,name:item.name,quantity:item.quantity,kind:item.kind,occurredAt:item.occurredAt};
  });
 if(typeof preferPantryIngredients!=='boolean'||typeof recipePreferencesUpdatedAt!=='number'||!Number.isFinite(recipePreferencesUpdatedAt)||recipePreferencesUpdatedAt<0)throw new Error('Pantry data has an unsupported format.');
 const items=candidate.items.map((entry):PantryItem=>{
  if(!entry||typeof entry!=='object')throw new Error('Pantry data contains an invalid food item.');
  const item=entry as Record<string,unknown>;
  if(typeof item.id!=='string'||!item.id||typeof item.name!=='string'||!item.name||typeof item.quantity!=='string'||!item.quantity||typeof item.expiryDate!=='string')throw new Error('Pantry data contains an invalid food item.');
  return {id:item.id,name:item.name,quantity:item.quantity,expiryDate:item.expiryDate};
 });
 const plannedMeals=candidate.plannedMeals??[];
 if(!Array.isArray(plannedMeals))throw new Error('Pantry data contains an invalid meal plan.');
 const normalizedMeals=plannedMeals.map((entry):PlannedMeal=>{
  if(!entry||typeof entry!=='object')throw new Error('Pantry data contains an invalid planned meal.');
  const meal=entry as Record<string,unknown>;
  if(typeof meal.id!=='string'||!meal.id||typeof meal.date!=='string'||!isValidDate(meal.date)||!isMealType(meal.mealType)||typeof meal.recipeId!=='string'||!meal.recipeId||typeof meal.updatedAt!=='number'||!Number.isFinite(meal.updatedAt)||meal.updatedAt<0)throw new Error('Pantry data contains an invalid planned meal.');
  if(meal.deletedAt!==undefined&&(typeof meal.deletedAt!=='number'||!Number.isFinite(meal.deletedAt)||meal.deletedAt<0))throw new Error('Pantry data contains an invalid planned meal.');
  let recipeSnapshot:PlannedRecipeSnapshot|undefined;
  if(meal.recipeSnapshot!==undefined){
   if(!meal.recipeSnapshot||typeof meal.recipeSnapshot!=='object')throw new Error('Pantry data contains an invalid recipe snapshot.');
   const snapshot=meal.recipeSnapshot as Record<string,unknown>;
   if(typeof snapshot.name!=='string'||!snapshot.name||typeof snapshot.emoji!=='string'||!snapshot.emoji)throw new Error('Pantry data contains an invalid recipe snapshot.');
   if(snapshot.sourceUrl!==undefined&&(typeof snapshot.sourceUrl!=='string'||!/^https?:\/\//i.test(snapshot.sourceUrl)))throw new Error('Pantry data contains an invalid recipe snapshot.');
   recipeSnapshot={name:snapshot.name,emoji:snapshot.emoji,...(typeof snapshot.sourceUrl==='string'?{sourceUrl:snapshot.sourceUrl}:{})};
  }
  return {id:meal.id,date:meal.date,mealType:meal.mealType,recipeId:meal.recipeId,updatedAt:meal.updatedAt,...(meal.deletedAt===undefined?{}:{deletedAt:meal.deletedAt}),...(recipeSnapshot?{recipeSnapshot}:{})};
 });
 return {version:1,items,expiryReminders:candidate.expiryReminders,expiryRemindersUpdatedAt,plannedMeals:normalizedMeals,preferPantryIngredients,recipePreferencesUpdatedAt,shoppingItems,foodEvents};
}

function isMealType(value:unknown):value is MealType{return value==='breakfast'||value==='lunch'||value==='dinner';}
function isValidDate(value:string):boolean{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(`${value}T00:00:00.000Z`);
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
}

export function readStoredPantry(key:string):PantryData|null{
 const raw=localStorage.getItem(key);
 return raw===null?null:normalizePantryData(JSON.parse(raw) as unknown);
}

export function saveStoredPantry(key:string,data:PantryData):void{
 localStorage.setItem(key,JSON.stringify(normalizePantryData(data)));
}

export function createPantryItem(name:string,quantity:string,expiryDate:string):PantryItem{
 return {id:crypto.randomUUID(),name:name.trim(),quantity:quantity.trim(),expiryDate};
}

export function sortPantryItems(items:PantryItem[]):PantryItem[]{
 return [...items].sort((a,b)=>(a.expiryDate||'9999').localeCompare(b.expiryDate||'9999')||a.name.localeCompare(b.name));
}

export function mergePantryData(local:PantryData,cloud:PantryData):PantryData{
 const items=new Map<string,PantryItem>();
 for(const item of cloud.items)items.set(item.id,item);
 for(const item of local.items)items.set(item.id,item);
 return {
  version:1,
  items:sortPantryItems([...items.values()]),
  ...mergeExpiryReminderPreference(local,cloud),
  plannedMeals:mergePlannedMeals(local.plannedMeals,cloud.plannedMeals),
  ...mergeRecipePreference(local,cloud),
  shoppingItems:mergeShoppingItems(local.shoppingItems??[],cloud.shoppingItems??[]),
  foodEvents:mergeFoodEvents(local.foodEvents??[],cloud.foodEvents??[])
 };
}

export function mergeFoodEvents(local:FoodEvent[],cloud:FoodEvent[]):FoodEvent[]{
 const byId=new Map<string,FoodEvent>();
 for(const event of [...cloud,...local])byId.set(event.id,event);
 return [...byId.values()].sort((a,b)=>b.occurredAt-a.occurredAt);
}

export function mergeShoppingItems(local:ShoppingItem[],cloud:ShoppingItem[]):ShoppingItem[]{
 const byName=new Map<string,ShoppingItem>();
 for(const item of [...cloud,...local]){
  const key=item.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().trim();
  const existing=byName.get(key);
  if(!existing||item.updatedAt>=existing.updatedAt)byName.set(key,item);
 }
 return [...byName.values()].sort((a,b)=>a.checked===b.checked?a.name.localeCompare(b.name):a.checked?1:-1);
}

export function addShoppingItems(data:PantryData,entries:ShoppingListInput[],now=Date.now()):PantryData{
 const byName=new Map(data.shoppingItems.map(item=>[item.name.toLocaleLowerCase().trim(),item]));
 for(const entry of entries){
  const key=entry.name.toLocaleLowerCase().trim();
  const existing=byName.get(key);
  byName.set(key,{
   id:existing?.id??crypto.randomUUID(),
   name:entry.name,
   quantity:existing?.quantity===entry.quantity?entry.quantity:entry.quantity,
   checked:false,
   recipeIds:[...(existing?.recipeIds??[]).filter(id=>id!==entry.recipeId),entry.recipeId].filter((id,index,ids)=>ids.indexOf(id)==index),
   updatedAt:Math.max(now,(existing?.updatedAt??0)+1)
  });
 }
 return {...data,shoppingItems:mergeShoppingItems([], [...byName.values()])};
}

export function toggleShoppingItem(data:PantryData,id:string,now=Date.now()):PantryData{
 return {...data,shoppingItems:data.shoppingItems.map(item=>item.id===id?{...item,checked:!item.checked,updatedAt:Math.max(now,item.updatedAt+1)}:item)};
}

export function removeShoppingItem(data:PantryData,id:string):PantryData{
 return {...data,shoppingItems:data.shoppingItems.filter(item=>item.id!==id)};
}

export function clearCheckedShoppingItems(data:PantryData):PantryData{
 return {...data,shoppingItems:data.shoppingItems.filter(item=>!item.checked)};
}

export function recordPantryAction(data:PantryData,item:PantryItem,kind:FoodEventKind,now=Date.now()):PantryData{
 const event:FoodEvent={id:crypto.randomUUID(),name:item.name,quantity:item.quantity,kind,occurredAt:now};
 return {...data,items:data.items.filter(entry=>entry.id!==item.id),foodEvents:mergeFoodEvents(data.foodEvents??[],[event])};
}

export function mergeExpiryReminderPreference(local:PantryData,cloud:PantryData):Pick<PantryData,'expiryReminders'|'expiryRemindersUpdatedAt'>{
 const localUpdatedAt=local.expiryRemindersUpdatedAt??0;
 const cloudUpdatedAt=cloud.expiryRemindersUpdatedAt??0;
 return localUpdatedAt>=cloudUpdatedAt
  ?{expiryReminders:local.expiryReminders,expiryRemindersUpdatedAt:localUpdatedAt}
  :{expiryReminders:cloud.expiryReminders,expiryRemindersUpdatedAt:cloudUpdatedAt};
}

export function mergeRecipePreference(local:PantryData,cloud:PantryData):Pick<PantryData,'preferPantryIngredients'|'recipePreferencesUpdatedAt'>{
 return local.recipePreferencesUpdatedAt>=cloud.recipePreferencesUpdatedAt
  ?{preferPantryIngredients:local.preferPantryIngredients,recipePreferencesUpdatedAt:local.recipePreferencesUpdatedAt}
  :{preferPantryIngredients:cloud.preferPantryIngredients,recipePreferencesUpdatedAt:cloud.recipePreferencesUpdatedAt};
}

export function mergePlannedMeals(local:PlannedMeal[],cloud:PlannedMeal[]):PlannedMeal[]{
 const bySlot=new Map<string,PlannedMeal>();
 for(const [entries,preferOnTie] of [[cloud,false],[local,true]] as const)for(const meal of entries){
  const key=`${meal.date}:${meal.mealType}`,existing=bySlot.get(key);
  if(!existing||meal.updatedAt>existing.updatedAt||(preferOnTie&&meal.updatedAt===existing.updatedAt))bySlot.set(key,meal);
 }
 return [...bySlot.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.mealType.localeCompare(b.mealType));
}

export function upsertPlannedMeal(data:PantryData,date:string,mealType:MealType,recipeId:string,now=Date.now(),recipeSnapshot?:PlannedRecipeSnapshot):PantryData{
 const previous=data.plannedMeals.find(meal=>meal.date===date&&meal.mealType===mealType);
 const meal:PlannedMeal={
  id:previous?.id??crypto.randomUUID(),
  date,
  mealType,
  recipeId,
  updatedAt:Math.max(now,(previous?.updatedAt??0)+1),
  ...(recipeSnapshot?{recipeSnapshot}:{})
 };
 return {...data,plannedMeals:mergePlannedMeals(data.plannedMeals.filter(item=>item.date!==date||item.mealType!==mealType),[meal])};
}

export function removePlannedMeal(data:PantryData,id:string,now=Date.now()):PantryData{
 return {...data,plannedMeals:data.plannedMeals.map(meal=>meal.id===id?{...meal,updatedAt:Math.max(now,meal.updatedAt+1),deletedAt:Math.max(now,meal.updatedAt+1)}:meal)};
}

export function pantryItemsEqual(first:PantryItem[],second:PantryItem[]):boolean{
 const a=sortPantryItems(first),b=sortPantryItems(second);
 return a.length===b.length&&a.every((item,index)=>{
  const other=b[index];
  return item.id===other.id&&item.name===other.name&&item.quantity===other.quantity&&item.expiryDate===other.expiryDate;
 });
}

export function accountPantryKey(email:string):string{
 return `${ANONYMOUS_PANTRY_KEY}:${email.trim().toLowerCase()}`;
}

export function emptyPantryData():PantryData{return emptyPantry();}
