import {useCallback,useEffect,useRef,useState} from 'react';
import type {GoogleSession} from './googleDrive';
import {readDrivePantry,writeDrivePantry} from './googleDrive';
import {
 accountPantryKey,ANONYMOUS_PANTRY_KEY,addShoppingItems,clearCheckedShoppingItems,createPantryItem,emptyPantryData,mergePantryData,
 pantryItemsEqual,readStoredPantry,recordPantryAction,removePlannedMeal,removeShoppingItem,saveStoredPantry,sortPantryItems,toggleShoppingItem,type MealType,type PantryData,type PantryItem,type PlannedRecipeSnapshot,type ShoppingListInput,upsertPlannedMeal,type FoodEventKind
} from './pantryData';

export type PantrySyncStatus='loading'|'ready'|'conflict'|'error';
export type PantryConflict={local:PantryData;cloud:PantryData};
type ConflictChoice='local'|'cloud'|'merge';
type StoreContext={session:GoogleSession;storageKey:string;fileId:string|null};

function message(error:unknown):string{return error instanceof Error?error.message:'An unexpected pantry sync error occurred.';}

export function usePantrySync(session:GoogleSession|null){
 const [data,setData]=useState<PantryData>(emptyPantryData);
 const [status,setStatus]=useState<PantrySyncStatus>('loading');
 const [error,setError]=useState('');
 const [conflict,setConflict]=useState<PantryConflict|null>(null);
 const [resolving,setResolving]=useState(false);
 const [store,setStore]=useState<StoreContext|null>(null);
 const sequence=useRef(0);
 const dataRef=useRef(data);
 const queue=useRef<Promise<void>>(Promise.resolve());
 const storeRef=useRef<StoreContext|null>(store);
 const statusRef=useRef(status);

 dataRef.current=data;storeRef.current=store;statusRef.current=status;

 useEffect(()=>{
  const current=++sequence.current;
  let cancelled=false;
  setError('');setConflict(null);setStore(null);setStatus('loading');
  if(!session){
   const empty=emptyPantryData();
   dataRef.current=empty;setData(empty);
   try{
    const local=readStoredPantry(ANONYMOUS_PANTRY_KEY)||emptyPantryData();
    dataRef.current=local;setData(local);setStatus('ready');
   }catch(e){
    dataRef.current=empty;setData(empty);
    setError(message(e));setStatus('error');
   }
   return ()=>{cancelled=true;};
  }

  const account=session;
  const storageKey=accountPantryKey(account.email);
  void (async()=>{
   try{
    const accountLocal=readStoredPantry(storageKey);
    const local=accountLocal||readStoredPantry(ANONYMOUS_PANTRY_KEY)||emptyPantryData();
    const remote=await readDrivePantry(account);
    if(cancelled||current!==sequence.current)return;
    if(local.items.length>0&&remote.data.items.length>0&&!pantryItemsEqual(local.items,remote.data.items)){
     const context={session:account,storageKey,fileId:remote.fileId};
     setStore(context);storeRef.current=context;
     dataRef.current=local;setData(local);setConflict({local,cloud:remote.data});setStatus('conflict');
     return;
    }
    const selected=mergePantryData(local,remote.data);
    const context={session:account,storageKey,fileId:remote.fileId};
    setStore(context);storeRef.current=context;
    saveStoredPantry(storageKey,selected);
    dataRef.current=selected;setData(selected);
    const nextFile=await writeDrivePantry(account,remote.fileId,selected);
    if(cancelled||current!==sequence.current)return;
    context.fileId=nextFile;
    setStatus('ready');
   }catch(e){
    if(cancelled||current!==sequence.current)return;
    setError(message(e));setStatus('error');
   }
  })();
  return ()=>{cancelled=true;};
 },[session?.email,session?.accessToken]);

 const persist=useCallback((next:PantryData):Promise<void>=>{
  const context=storeRef.current;
  const storageKey=context?.storageKey||ANONYMOUS_PANTRY_KEY;
  const previous=queue.current;
  const operation=previous.catch(()=>undefined).then(async()=>{
   saveStoredPantry(storageKey,next);
   if(context){
    const nextFile=await writeDrivePantry(context.session,context.fileId,next);
    context.fileId=nextFile;
   }
  });
  queue.current=operation;
  return operation;
 },[]);

 const update=useCallback(async(updater:(current:PantryData)=>PantryData)=>{
  const activeStore=storeRef.current;
  if(statusRef.current!=='ready'||(session?activeStore?.session.accessToken!==session.accessToken:activeStore!==null))return;
  const next=updater(dataRef.current);
  dataRef.current=next;setData(next);setError('');
  try{await persist(next);}catch(e){setError(message(e));}
 },[persist,session]);

 const addItem=useCallback(async(name:string,quantity:string,expiryDate:string)=>{
  if(!name.trim()||!quantity.trim())return;
  await update(current=>({...current,items:sortPantryItems([...current.items,createPantryItem(name,quantity,expiryDate)])}));
 },[update]);

 const removeItem=useCallback(async(id:string)=>{
  await update(current=>({...current,items:current.items.filter(item=>item.id!==id)}));
 },[update]);

 const recordFoodAction=useCallback(async(id:string,kind:FoodEventKind)=>{
  await update(current=>{
   const item=current.items.find(entry=>entry.id===id);
   return item?recordPantryAction(current,item,kind):current;
  });
 },[update]);

 const setExpiryReminders=useCallback(async(enabled:boolean)=>{
  await update(current=>({...current,expiryReminders:enabled,expiryRemindersUpdatedAt:Math.max(Date.now(),(current.expiryRemindersUpdatedAt??0)+1)}));
 },[update]);

 const setPreferPantryIngredients=useCallback(async(enabled:boolean)=>{
  await update(current=>({...current,preferPantryIngredients:enabled,recipePreferencesUpdatedAt:Math.max(Date.now(),current.recipePreferencesUpdatedAt+1)}));
 },[update]);

 const planMeal=useCallback(async(date:string,mealType:MealType,recipeId:string,recipeSnapshot?:PlannedRecipeSnapshot)=>{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!recipeId)return;
  await update(current=>upsertPlannedMeal(current,date,mealType,recipeId,Date.now(),recipeSnapshot));
 },[update]);

 const removeMeal=useCallback(async(id:string)=>{
  await update(current=>removePlannedMeal(current,id));
 },[update]);

 const addToShopping=useCallback(async(entries:ShoppingListInput[])=>{
  if(!entries.length)return;
  await update(current=>addShoppingItems(current,entries));
 },[update]);

 const toggleShopping=useCallback(async(id:string)=>{
  await update(current=>toggleShoppingItem(current,id));
 },[update]);

 const removeShopping=useCallback(async(id:string)=>{
  await update(current=>removeShoppingItem(current,id));
 },[update]);

 const clearCheckedShopping=useCallback(async()=>{
  await update(current=>clearCheckedShoppingItems(current));
 },[update]);

 const resolveConflict=useCallback(async(choice:ConflictChoice)=>{
  const context=storeRef.current;
  if(!conflict||!context||resolving)return;
  const merged=mergePantryData(conflict.local,conflict.cloud);
  const selected={...merged,items:choice==='cloud'?conflict.cloud.items:choice==='local'?conflict.local.items:merged.items};
  setResolving(true);setError('');
  try{
   const nextFile=await writeDrivePantry(context.session,context.fileId,selected);
   saveStoredPantry(context.storageKey,selected);
   context.fileId=nextFile;
   dataRef.current=selected;setData(selected);setConflict(null);setStatus('ready');
  }catch(e){setError(message(e));}
  finally{setResolving(false);}
 },[conflict,resolving]);

 const connected=session?store?.session.accessToken===session.accessToken:store===null;
 return {
  data:connected?data:emptyPantryData(),
  status:connected?status:'loading',
  error:connected?error:'',
  conflict:connected?conflict:null,
  resolving,addItem,removeItem,recordFoodAction,setExpiryReminders,setPreferPantryIngredients,planMeal,removeMeal,addToShopping,toggleShopping,removeShopping,clearCheckedShopping,resolveConflict
 };
}

export type {MealType,PantryItem};
