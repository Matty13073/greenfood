import {useState} from 'react';
import {BellRing,LogIn,LogOut} from 'lucide-react';
import type {Lang} from './data';
import {isGoogleSignInConfigured,signInWithGoogle,type GoogleSession} from './googleDrive';
import type {PantrySyncStatus} from './usePantrySync';

type Props={
 account:GoogleSession|null;
 lang:Lang;
 syncStatus:PantrySyncStatus;
 syncError:string;
 expiryReminders:boolean;
 onSignIn:(account:GoogleSession)=>void;
 onSignOut:()=>void;
 onReminderChange:(enabled:boolean)=>Promise<void>;
};
const t=(lang:Lang,it:string,en:string)=>lang==='it'?it:en;

export default function AccountPanel({account,lang,syncStatus,syncError,expiryReminders,onSignIn,onSignOut,onReminderChange}:Props){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');

 async function connect(){
  setBusy(true);setError('');
  try{onSignIn(await signInWithGoogle());}
  catch(e){setError(e instanceof Error?e.message:t(lang,'Accesso Google non riuscito. Riprova.','Google sign-in failed. Please try again.'));}
  finally{setBusy(false);}
 }

 if(account)return <section className="panel account-v2">
  <div className="account-user"><div><h2>{t(lang,'Account Google','Google account')}</h2><p>{account.email}</p></div><button className="off-secondary" onClick={onSignOut}><LogOut size={17}/>{t(lang,'Esci','Sign out')}</button></div>
  {syncStatus==='loading'&&<p role="status">{t(lang,'Caricamento della dispensa privata…','Loading your private pantry…')}</p>}
  {syncStatus==='ready'&&<p className="muted">{t(lang,'Dispensa sincronizzata nell’area privata di GreenFood su Google Drive.','Pantry synced in GreenFood’s private Google Drive app data.')}</p>}
  {syncStatus==='conflict'&&<p role="status">{t(lang,'Scegli come gestire le dispense prima di continuare.','Choose how to handle the pantries before continuing.')}</p>}
  {error&&<div className="off-alert" role="alert">{error}</div>}
  {syncError&&<div className="off-alert" role="alert">{t(lang,'Sincronizzazione non riuscita: ','Sync failed: ')}{syncError}</div>}
  <div className="notification-preference"><BellRing size={21}/><div className="grow"><strong>{t(lang,'Promemoria scadenze','Expiry reminders')}</strong><small>{t(lang,'Preferenza salvata; le notifiche push non sono attive.','Preference saved; push notifications are not enabled.')}</small></div><input type="checkbox" checked={expiryReminders} disabled={syncStatus!=='ready'} aria-label={t(lang,'Attiva preferenza promemoria scadenze','Enable expiry reminder preference')} onChange={event=>void onReminderChange(event.currentTarget.checked)}/></div>
 </section>;

 return <section className="panel account-v2">
  <h2>{t(lang,'Accedi con Google','Sign in with Google')}</h2>
  <p>{t(lang,'Usa il tuo account Google per sincronizzare la dispensa. GreenFood non crea una password separata.','Use your Google account to sync your pantry. GreenFood does not create a separate password.')}</p>
  <button className="primary" type="button" disabled={busy||!isGoogleSignInConfigured} onClick={()=>void connect()}><LogIn size={18}/>{busy?t(lang,'Connessione…','Connecting…'):t(lang,'Continua con Google','Continue with Google')}</button>
  {!isGoogleSignInConfigured&&<div className="notice" role="status">{t(lang,'Per attivare l’accesso, configura VITE_GOOGLE_CLIENT_ID seguendo LEGGIMI.txt. La dispensa locale resta disponibile.','To enable sign-in, configure VITE_GOOGLE_CLIENT_ID as described in LEGGIMI.txt. Your local pantry remains available.')}</div>}
  {error&&<div className="off-alert" role="alert">{error}</div>}
 </section>;
}
