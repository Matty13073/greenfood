import {useState,type FormEvent} from 'react';
import {Check,Plus,Trash2} from 'lucide-react';
import type {Lang} from './data';
import type {ShoppingItem} from './pantryData';
import type {PantrySyncStatus} from './usePantrySync';
import type {ShoppingListInput} from './pantryData';

type Props={
 items:ShoppingItem[];
 lang:Lang;
 syncStatus:PantrySyncStatus;
 syncError:string;
 onAdd:(entries:ShoppingListInput[])=>Promise<void>;
 onToggle:(id:string)=>Promise<void>;
 onRemove:(id:string)=>Promise<void>;
 onClearChecked:()=>Promise<void>;
};

const t=(lang:Lang,it:string,en:string)=>lang==='it'?it:en;

export default function ShoppingList({items,lang,syncStatus,syncError,onAdd,onToggle,onRemove,onClearChecked}:Props){
 const [name,setName]=useState('');
 const [quantity,setQuantity]=useState('');
 const [busy,setBusy]=useState(false);
 const ready=syncStatus==='ready';
 const remaining=items.filter(item=>!item.checked).length;

 async function addItem(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!ready||busy||!name.trim())return;
  setBusy(true);
  try{await onAdd([{name:name.trim(),quantity:quantity.trim()||t(lang,'1 unità','1 item'),recipeId:'manual'}]);setName('');setQuantity('');}
  finally{setBusy(false);}
 }

 return <section className="shopping-list">
  {syncError&&<div className="off-alert" role="alert">{syncError}</div>}
  <form className="shopping-add-form" onSubmit={event=>void addItem(event)}>
   <label>{t(lang,'Alimento','Food')}<input value={name} onChange={event=>setName(event.target.value)} maxLength={100} required disabled={!ready||busy} placeholder={t(lang,'Es. Pomodori','E.g. Tomatoes')}/></label>
   <label>{t(lang,'Quantità','Quantity')}<input value={quantity} onChange={event=>setQuantity(event.target.value)} maxLength={40} disabled={!ready||busy} placeholder={t(lang,'Es. 400 g','E.g. 400 g')}/></label>
   <button className="primary" type="submit" disabled={!ready||busy}><Plus size={17}/>{t(lang,'Aggiungi','Add')}</button>
  </form>
  <div className="shopping-list-head">
   <div><strong>{remaining}</strong><small>{t(lang,'articoli da acquistare','items to buy')}</small></div>
   {items.some(item=>item.checked)&&<button className="text-button" type="button" disabled={!ready||busy} onClick={()=>void onClearChecked()}>{t(lang,'Rimuovi acquistati','Remove bought')}</button>}
  </div>
  {items.length===0?<div className="panel empty shopping-empty"><ShoppingBasketIcon/><p>{t(lang,'La lista è vuota. Aggiungi le ricette dalle schede o inserisci un alimento manualmente.','The list is empty. Add recipes from their cards or enter a food manually.')}</p></div>:
   <div className="shopping-items">{items.map(item=><article className={'shopping-item '+(item.checked?'checked':'')} key={item.id}>
    <button className="shopping-check" type="button" aria-label={item.checked?t(lang,'Segna da acquistare','Mark as to buy'):t(lang,'Segna acquistato','Mark as bought')} onClick={()=>void onToggle(item.id)}>{item.checked&&<Check size={16}/>}</button>
    <div className="grow"><strong>{item.name}</strong><small>{item.quantity}</small></div>
    <button className="icon-button" type="button" aria-label={`${t(lang,'Rimuovi','Remove')} ${item.name}`} disabled={!ready} onClick={()=>void onRemove(item.id)}><Trash2 size={16}/></button>
   </article>)}</div>}
 </section>;
}

function ShoppingBasketIcon(){
 return <svg aria-hidden="true" width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 10 2 9h10l2-9"/><path d="M3 10h18"/><path d="m8 10 4-7 4 7"/></svg>;
}
