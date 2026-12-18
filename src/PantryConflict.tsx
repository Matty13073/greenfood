import {Copy,GitMerge,HardDrive} from 'lucide-react';
import type {Lang} from './data';
import type {PantryConflict} from './usePantrySync';

type Props={conflict:PantryConflict;lang:Lang;busy:boolean;error:string;onResolve:(choice:'local'|'cloud'|'merge')=>void};
const t=(lang:Lang,it:string,en:string)=>lang==='it'?it:en;

export default function PantryConflict({conflict,lang,busy,error,onResolve}:Props){
 return <section className="panel pantry-conflict" aria-labelledby="pantry-conflict-title">
  <h2 id="pantry-conflict-title">{t(lang,'Due dispense da sincronizzare','Two pantries need syncing')}</h2>
  <p>{t(lang,'Sono presenti alimenti sia su questo dispositivo sia nel tuo spazio privato Google Drive. Scegli come procedere: nessun dato verrà sostituito finché non fai una scelta.','There are foods both on this device and in your private Google Drive app data. Choose how to proceed; neither copy is replaced until you choose.')}</p>
  <div className="pantry-conflict-counts"><span>{t(lang,'Locale','On this device')}: <strong>{conflict.local.items.length}</strong></span><span>{t(lang,'Google Drive','Google Drive')}: <strong>{conflict.cloud.items.length}</strong></span></div>
  <div className="pantry-conflict-actions">
   <button className="off-secondary" disabled={busy} onClick={()=>onResolve('local')}><Copy size={17}/>{t(lang,'Usa la dispensa locale','Use local pantry')}</button>
   <button className="off-secondary" disabled={busy} onClick={()=>onResolve('cloud')}><HardDrive size={17}/>{t(lang,'Usa Google Drive','Use Google Drive')}</button>
   <button className="primary" disabled={busy} onClick={()=>onResolve('merge')}><GitMerge size={17}/>{t(lang,'Unisci entrambe','Merge both')}</button>
  </div>
  {error&&<div className="off-alert" role="alert">{t(lang,'Scelta non salvata: ','Choice was not saved: ')}{error}</div>}
 </section>;
}
