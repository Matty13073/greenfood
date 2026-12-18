import {useState,type FormEvent} from 'react';
import {Search,Trash2} from 'lucide-react';
import type {Lang} from './data';
import type {PantryData,PantryItem} from './pantryData';
import type {PantrySyncStatus} from './usePantrySync';

type Props={
 accountEmail:string|null;
 data:PantryData;
 lang:Lang;
 syncStatus:PantrySyncStatus;
 syncError:string;
 onAdd:(name:string,quantity:string,expiryDate:string)=>Promise<void>;
 onRemove:(id:string)=>Promise<void>;
};
const t=(lang:Lang,it:string,en:string)=>lang==='it'?it:en;

export default function SyncedPantry({accountEmail,data,lang,syncStatus,syncError,onAdd,onRemove}:Props){
 const [name,setName]=useState(''),[quantity,setQuantity]=useState(''),[expiryDate,setExpiryDate]=useState(''),[query,setQuery]=useState(''),[busy,setBusy]=useState(false);
 const ready=syncStatus==='ready';
 const items=data.items.filter(item=>item.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

 async function addItem(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!ready||busy)return;
  setBusy(true);
  try{await onAdd(name.trim(),quantity.trim(),expiryDate);setName('');setQuantity('');setExpiryDate('');}
  finally{setBusy(false);}
 }

 return <section className="panel synced-pantry">
  <p>{accountEmail
   ?t(lang,'Sincronizzazione privata con Google Drive.','Private sync with Google Drive.')
   :t(lang,'Dispensa salvata solo su questo dispositivo. Accedi con Google per sincronizzarla.','Pantry saved only on this device. Sign in with Google to sync it.')}</p>
  {syncStatus==='loading'&&<p role="status">{t(lang,'Caricamento dispensa…','Loading pantry…')}</p>}
  {syncStatus==='conflict'&&<p role="status">{t(lang,'Scegli come gestire le dispense per completare la sincronizzazione.','Choose how to handle the pantries to finish syncing.')}</p>}
  {syncError&&<div className="off-alert" role="alert">{t(lang,'Sincronizzazione non riuscita: ','Sync failed: ')}{syncError}</div>}
  <form className="pantry-add-form" onSubmit={event=>void addItem(event)}>
   <label>{t(lang,'Alimento','Food')}<input value={name} onChange={event=>setName(event.target.value)} required maxLength={100} disabled={!ready||busy} placeholder={t(lang,'Es. Latte','E.g. Milk')}/></label>
   <label>{t(lang,'Quantità','Quantity')}<input value={quantity} onChange={event=>setQuantity(event.target.value)} required maxLength={60} disabled={!ready||busy} placeholder={t(lang,'Es. 1 L','E.g. 1 L')}/></label>
   <label>{t(lang,'Scadenza (facoltativa)','Expiry (optional)')}<input type="date" value={expiryDate} onChange={event=>setExpiryDate(event.target.value)} disabled={!ready||busy}/></label>
   <button className="primary" type="submit" disabled={!ready||busy}>{t(lang,'Aggiungi alla dispensa','Add to pantry')}</button>
  </form>
  <label className="search"><Search size={20}/><input aria-label={t(lang,'Cerca alimento','Search food')} placeholder={t(lang,'Cerca un alimento…','Search for food…')} value={query} onChange={event=>setQuery(event.target.value)}/></label>
  {items.length===0?<p className="muted">{data.items.length?t(lang,'Nessun alimento trovato.','No foods found.'):t(lang,'La dispensa è vuota: aggiungi il primo alimento.','Your pantry is empty. Add your first food.')}</p>:
   <div className="synced-pantry-list">{items.map((item:PantryItem)=><div className="synced-pantry-item" key={item.id}><div className="grow"><strong>{item.name}</strong><small>{item.quantity}{item.expiryDate?` · ${t(lang,'Scade il','Expires')} ${item.expiryDate}`:''}</small></div><button className="icon-button" aria-label={`${t(lang,'Rimuovi','Remove')} ${item.name}`} disabled={!ready} onClick={()=>void onRemove(item.id)}><Trash2 size={17}/></button></div>)}</div>}
 </section>;
}
