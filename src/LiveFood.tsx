import {useEffect,useRef,useState,type ChangeEvent} from 'react';
import {Camera,ScanBarcode,Search,ImagePlus,Square,ExternalLink,Info,Apple,LoaderCircle} from 'lucide-react';
import {BrowserMultiFormatReader,type IScannerControls} from '@zxing/browser';
import {BarcodeFormat,DecodeHintType} from '@zxing/library';
import {ApiError,lookup,searchFood,validCode,productName,numberValue,type Product} from './foodApi';
import type {Lang} from './data';
const t=(l:Lang,it:string,en:string)=>l==='it'?it:en;
const reader=(hard=false)=>new BrowserMultiFormatReader(new Map<DecodeHintType,unknown>([[DecodeHintType.POSSIBLE_FORMATS,[BarcodeFormat.EAN_13,BarcodeFormat.EAN_8,BarcodeFormat.UPC_A,BarcodeFormat.UPC_E,BarcodeFormat.ITF]],...(hard?[[DecodeHintType.TRY_HARDER,true] as [DecodeHintType,unknown]]:[])]));
type NativeDetector={detect(source:HTMLVideoElement|HTMLImageElement|HTMLCanvasElement):Promise<{rawValue:string}[]>};
type NativeDetectorConstructor=new (options:{formats:string[]})=>NativeDetector;
function nativeDetector():NativeDetector|null{
 try{const Detector=(globalThis as typeof globalThis & {BarcodeDetector?:NativeDetectorConstructor}).BarcodeDetector;return Detector?new Detector({formats:['ean_13','ean_8','upc_a','upc_e','itf']}):null;}catch{return null;}
}
async function readPhoto(url:string):Promise<string>{
 // Keep the original successful gallery decoding path first.
 try{const result=await reader().decodeFromImageUrl(url);if(validCode(result.getText()))return result.getText();}catch{/* try alternatives */}
 const img=new Image();await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('image'));img.src=url;});
 const native=nativeDetector();if(native){try{const hit=(await native.detect(img)).find(x=>validCode(x.rawValue));if(hit)return hit.rawValue;}catch{/* optional */}}
 const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h)throw new Error('image');
 const decoder=reader(true),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas');
 // Try the whole image and a central crop, scaled to a useful size, with a rotated alternative.
 for(const fraction of [1,0.65]){const sw=Math.round(w*fraction),sh=Math.round(h*fraction),sx=Math.round((w-sw)/2),sy=Math.round((h-sh)/2);const scale=Math.min(1,1800/Math.max(sw,sh));const dw=Math.max(1,Math.round(sw*scale)),dh=Math.max(1,Math.round(sh*scale));
  for(const rotate of [false,true]){canvas.width=rotate?dh:dw;canvas.height=rotate?dw:dh;ctx.setTransform(1,0,0,1,0,0);if(rotate){ctx.translate(dh,0);ctx.rotate(Math.PI/2);}ctx.drawImage(img,sx,sy,sw,sh,0,0,dw,dh);try{const value=decoder.decodeFromCanvas(canvas).getText();if(validCode(value))return value;}catch{/* next attempt */}}
 }
 throw new Error('barcode');
}
function errorText(lang:Lang,e:unknown){
 const kind=e instanceof ApiError?e.kind:'network';
 return kind==='missing'?t(lang,'Prodotto non presente in Open Food Facts. Verifica il codice sulla confezione.','Product not found in Open Food Facts. Check the package barcode.'):
 kind==='rate'?t(lang,'Limite temporaneo delle richieste raggiunto. Riprova tra un minuto.','Temporary request limit reached. Try again in a minute.'):
 kind==='unavailable'?t(lang,'Open Food Facts è temporaneamente non disponibile per la ricerca. Riprova tra poco.','Open Food Facts search is temporarily unavailable. Please try again shortly.'):
 kind==='invalid'?t(lang,'Inserisci un codice numerico di 8, 12, 13 o 14 cifre.','Enter an 8, 12, 13 or 14-digit numeric barcode.'):
 t(lang,'Database non raggiungibile. Controlla Internet e riprova.','Database unavailable. Check your internet connection and try again.');
}
function ProductImage({p}:{p:Product}){const [broken,setBroken]=useState(false);const url=p.image_front_url||p.image_front_small_url;useEffect(()=>setBroken(false),[url]);return url&&!broken?<img className="off-image" src={url} alt="" onError={()=>setBroken(true)} loading="lazy"/>:<div className="off-image off-placeholder"><Apple size={42}/></div>}
function Attribution({lang}:{lang:Lang}){return <div className="off-attribution">{t(lang,'Dati alimentari: ','Food data: ')}<a href="https://world.openfoodfacts.org/" target="_blank" rel="noreferrer">Open Food Facts</a> · <a href="https://world.openfoodfacts.org/terms-of-use" target="_blank" rel="noreferrer">ODbL / {t(lang,'licenze immagini','image licenses')}</a>. {t(lang,'I dati possono essere incompleti: verifica sempre la confezione.','Data may be incomplete: always check the packaging.')}</div>}
function ProductCard({p,lang}:{p:Product;lang:Lang}){
 const fmt=(n:number|null)=>n===null?'—':new Intl.NumberFormat(lang,{maximumFractionDigits:2}).format(n);
 const kj=numberValue(p,'energy-kj_100g')??numberValue(p,'energy_100g');
 const kcal=numberValue(p,'energy-kcal_100g')??(kj===null?null:kj/4.184);
 const macros=[['carbohydrates',t(lang,'Carboidrati','Carbs')],['proteins',t(lang,'Proteine','Protein')],['fat',t(lang,'Grassi','Fat')],['sugars',t(lang,'Zuccheri','Sugars')],['saturated-fat',t(lang,'Grassi saturi','Saturated fat')],['fiber',t(lang,'Fibre','Fiber')],['salt',t(lang,'Sale','Salt')]];
 const grade=(p.nutriscore_grade||p.nutrition_grades||'').toUpperCase();
 const ingredients=(lang==='it'?p.ingredients_text_it:p.ingredients_text_en)||p.ingredients_text||p.ingredients_text_en||p.ingredients_text_it;
 const allergens=p.allergens_tags?.length?p.allergens_tags.map(a=>a.replace(/^[a-z]{2}:/,'').replace(/-/g,' ')).join(', '):p.allergens;
 return <article className="panel off-detail"><div className="off-product-head"><ProductImage p={p}/><div className="grow"><span className="tag">Open Food Facts</span><h2>{productName(p,lang)}</h2><p>{[p.brands,p.quantity].filter(Boolean).join(' · ')}</p><small>{p.code||''}</small>{/^[A-E]$/.test(grade)&&<div className="nutri-row" aria-label={`Nutri-Score ${grade}`}><span>Nutri-Score</span>{['A','B','C','D','E'].map((g,i)=><b key={g} className={grade===g?'nutri-active':''} style={{background:['#137547','#76a648','#d8bc35','#d58d35','#bf533a'][i]}}>{g}</b>)}</div>}</div></div><div className="off-energy"><span>{t(lang,'Energia per 100 g / 100 ml (come riportata dalla fonte)','Energy per 100 g / 100 ml (as reported by source)')}</span><strong>{fmt(kcal)} {kcal!==null?'kcal':''}</strong>{kj!==null&&<small>{fmt(kj)} kJ</small>}</div><div className="off-macros">{macros.map(([key,label])=>{const value=numberValue(p,`${key}_100g`);return <div key={key}><small>{label}</small><b>{fmt(value)}{value!==null?' g':''}</b></div>})}</div><small>{t(lang,'Valori riferiti a 100 g o 100 ml; non alla confezione intera. — = non disponibile.','Values per 100 g or 100 ml, not per package. — = unavailable.')}</small><div className="off-text"><h3>{t(lang,'Ingredienti','Ingredients')}</h3><p>{ingredients||t(lang,'Non disponibili.','Unavailable.')}</p><h3>{t(lang,'Allergeni riportati','Reported allergens')}</h3><p>{allergens||t(lang,'Non disponibili: non significa assenza di allergeni.','Unavailable: this does not mean allergen-free.')}</p></div><div className="notice"><Info size={18}/><span>{t(lang,'Scadenza: non è ricavabile da un normale codice a barre. Gestisci le date dalla dispensa.','Expiry cannot be determined from an ordinary barcode. Manage expiry dates in your pantry.')}</span></div>{p.code&&<a className="off-source" href={`https://world.openfoodfacts.org/product/${encodeURIComponent(p.code)}`} target="_blank" rel="noreferrer">{t(lang,'Scheda originale e attribuzioni','Original product and credits')} <ExternalLink size={16}/></a>}</article>
}
type CameraCapabilities = MediaTrackCapabilities & {focusMode?: string[]; torch?: boolean};
type CameraAdvanced = MediaTrackConstraintSet & {focusMode?: string; torch?: boolean};
function useRequest(){const active=useRef<AbortController|null>(null);useEffect(()=>()=>active.current?.abort(),[]);return active;}
export function LiveScanner({lang}:{lang:Lang}){
 const [code,setCode]=useState(''),[product,setProduct]=useState<Product|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState<unknown>(null),[cameraError,setCameraError]=useState(''),[camera,setCamera]=useState<'idle'|'starting'|'live'>('idle'),[photoBusy,setPhotoBusy]=useState(false);
 const [devices,setDevices]=useState<MediaDeviceInfo[]>([]),[chosenCamera,setChosenCamera]=useState(''),[resolution,setResolution]=useState(''),[canTorch,setCanTorch]=useState(false),[torchOn,setTorchOn]=useState(false);
 const video=useRef<HTMLVideoElement>(null),controls=useRef<IScannerControls|null>(null),generation=useRef(0),mounted=useRef(true),streamRef=useRef<MediaStream|null>(null),nativeTimer=useRef<number|null>(null),photoGeneration=useRef(0),request=useRequest();
 function stopCamera(update=true){generation.current++;if(nativeTimer.current!==null){window.clearTimeout(nativeTimer.current);nativeTimer.current=null;}controls.current?.stop();controls.current=null;streamRef.current?.getTracks().forEach(x=>x.stop());streamRef.current=null;if(video.current){video.current.pause();video.current.srcObject=null;}if(update){setCamera('idle');setCanTorch(false);setTorchOn(false);setResolution('');}}
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;photoGeneration.current++;stopCamera(false);}},[]);
 useEffect(()=>{const onHidden=()=>{if(document.hidden)stopCamera()};document.addEventListener('visibilitychange',onHidden);return()=>document.removeEventListener('visibilitychange',onHidden)},[]);
 async function find(raw:string){const value=raw.replace(/\s/g,'');setCode(value);stopCamera();request.current?.abort();request.current=null;setProduct(null);setError(null);if(!validCode(value)){setBusy(false);setError(new ApiError('invalid'));return;}const ac=new AbortController();request.current=ac;setBusy(true);const timer=window.setTimeout(()=>ac.abort('timeout'),18000);try{const p=await lookup(value,ac.signal);if(request.current===ac&&mounted.current)setProduct(p);}catch(e){if(request.current===ac&&mounted.current&&(!ac.signal.aborted||ac.signal.reason==='timeout'))setError(e);}finally{clearTimeout(timer);if(request.current===ac&&mounted.current)setBusy(false);}}
 async function startCamera(deviceId=chosenCamera){
  stopCamera();setCameraError('');if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){setCameraError('secure');return;}
  const id=++generation.current;setCamera('starting');
  const current=()=>id===generation.current&&mounted.current;
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{...(deviceId?{deviceId:{exact:deviceId}}:{facingMode:{ideal:'environment'}}),width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:24}}});
   if(!current()){stream.getTracks().forEach(x=>x.stop());return;}
   streamRef.current=stream;const element=video.current;if(!element)throw new Error('video');
   const track=stream.getVideoTracks()[0];
   const caps=typeof track.getCapabilities==='function'?track.getCapabilities() as CameraCapabilities:{} as CameraCapabilities;
   if(caps.focusMode?.includes('continuous')){try{await track.applyConstraints({advanced:[{focusMode:'continuous'} as CameraAdvanced]});}catch{/* optional; keep scanning */}}
   if(!current())return;
   const scanner=await reader().decodeFromStream(stream,element,(result,_error,ctrl)=>{if(result&&current()){const text=result.getText();if(validCode(text)){ctrl.stop();void find(text);}}});
   if(!current()){scanner.stop();stream.getTracks().forEach(x=>x.stop());return;}
   controls.current=scanner;setCamera('live');
   // Native Android/Chromium detection when available, alongside the existing ZXing fallback.
   const detector=nativeDetector();if(detector){const tick=async()=>{if(!current())return;try{if(element.readyState>=2){const hits=await detector.detect(element);if(!current())return;const hit=hits.find(x=>validCode(x.rawValue));if(hit){void find(hit.rawValue);return;}}}catch{/* ZXing continues */}if(current())nativeTimer.current=window.setTimeout(()=>void tick(),650);};nativeTimer.current=window.setTimeout(()=>void tick(),650);}
   const settings=track.getSettings();
   setChosenCamera(settings.deviceId||deviceId);
   setResolution(settings.width&&settings.height?`${settings.width} × ${settings.height}`:'');
   setCanTorch(caps.torch===true);
   try{const list=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId);if(current())setDevices(list);}catch{/* enumeration optional */}
  }catch(e){if(current()){stopCamera();setCameraError(e instanceof DOMException?e.name:'other');}}
 }
 async function toggleTorch(){const track=streamRef.current?.getVideoTracks()[0];if(!track)return;const id=generation.current;try{await track.applyConstraints({advanced:[{torch:!torchOn} as CameraAdvanced]});if(id===generation.current&&mounted.current)setTorchOn(!torchOn);}catch{if(id===generation.current&&mounted.current)setCanTorch(false);}}
 async function photo(file:File){stopCamera();const id=++photoGeneration.current;setPhotoBusy(true);setCameraError('');setError(null);setProduct(null);request.current?.abort();request.current=null;setBusy(false);const current=()=>mounted.current&&id===photoGeneration.current;const url=URL.createObjectURL(file);try{const value=await readPhoto(url);if(current())await find(value);}catch{if(current())setCameraError('photo');}finally{URL.revokeObjectURL(url);if(current())setPhotoBusy(false);}}
 function selectPhoto(e:ChangeEvent<HTMLInputElement>){const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void photo(f);}
 const cameraMessage=cameraError==='secure'?t(lang,'La fotocamera live richiede HTTPS o localhost. Sul telefono puoi caricare una foto oppure aprire il sito via HTTPS.','Live camera requires HTTPS or localhost. On mobile upload a photo or open the site via HTTPS.'):
 cameraError==='photo'?t(lang,'Codice non leggibile nella foto. Usa una foto nitida e ben illuminata o inserisci il codice manualmente.','Barcode unreadable. Use a sharp, well-lit photo or enter it manually.'):
 cameraError==='NotAllowedError'?t(lang,'Accesso alla fotocamera negato. Controlla le autorizzazioni del browser.','Camera permission denied. Check browser permissions.'):
 cameraError==='NotFoundError'?t(lang,'Nessuna fotocamera trovata.','No camera found.'):
 t(lang,'Impossibile avviare la fotocamera. Controlla che non sia in uso.','Could not start camera. Check whether it is already in use.');
 return <><section className="panel live-scanner"><div className={'live-view '+(camera==='idle'?'idle':'')}><video ref={video} muted playsInline autoPlay aria-label={t(lang,'Anteprima fotocamera','Camera preview')}/>{camera==='idle'&&<div className="live-placeholder"><ScanBarcode size={72} strokeWidth={1.2}/><span>{t(lang,'Inquadra un codice a barre','Point at a barcode')}</span></div>}{camera!=='idle'&&<div className="live-frame"/>}</div><div className="off-actions">{camera==='idle'?<button className="primary" disabled={photoBusy} onClick={()=>void startCamera()}><Camera size={19}/>{t(lang,'Avvia fotocamera','Start camera')}</button>:<button className="primary" onClick={()=>stopCamera()}><Square size={18}/>{camera==='starting'?t(lang,'Annulla apertura','Cancel opening'):t(lang,'Ferma fotocamera','Stop camera')}</button> }<label className={'off-secondary '+(photoBusy?'disabled':'')}><Camera size={19}/>{photoBusy?t(lang,'Analisi foto…','Reading photo…'):t(lang,'Scatta o scegli foto','Take or choose photo')}<input type="file" accept="image/*" capture="environment" aria-label={t(lang,'Scatta o scegli una foto del codice a barre','Take or choose a barcode photo')} disabled={photoBusy} onClick={()=>stopCamera()} onChange={selectPhoto}/></label><label className={'off-secondary '+(photoBusy?'disabled':'')}><ImagePlus size={19}/>{t(lang,'Carica dalla galleria','Upload from gallery')}<input type="file" accept="image/*" aria-label={t(lang,'Carica una foto dalla galleria','Upload a photo from gallery')} disabled={photoBusy} onClick={()=>stopCamera()} onChange={selectPhoto}/></label></div>{devices.length>1&&<div className="off-form"><label htmlFor="scanner-camera">{t(lang,'Seleziona fotocamera / obiettivo','Select camera / lens')}</label><select id="scanner-camera" className="off-secondary" style={{width:'100%'}} value={chosenCamera} disabled={camera==='starting'} onChange={e=>{const value=e.target.value;setChosenCamera(value);if(camera==='live')void startCamera(value);}}><option value="">{t(lang,'Automatica (posteriore preferita)','Automatic (rear preferred)')}</option>{devices.map((d,i)=><option key={d.deviceId} value={d.deviceId}>{d.label||`${t(lang,'Fotocamera','Camera')} ${i+1}`}</option>)}</select></div>}{camera==='live'&&<div className="off-actions">{canTorch&&<button type="button" className="off-secondary" onClick={()=>void toggleTorch()}>{torchOn?t(lang,'Spegni torcia','Turn torch off'):t(lang,'Accendi torcia','Turn torch on')}</button>}{resolution&&<small>{t(lang,'Risoluzione reale','Actual resolution')}: {resolution}</small>}</div>}<small>{t(lang,'Tieni il codice a 20–30 cm, ben illuminato. Se il video è sfocato, usa Scatta foto e attendi la messa a fuoco prima di confermare lo scatto.','Hold the barcode 20–30 cm away in good light. If the video is blurry, use Take photo and wait for focus before confirming the shot.')}</small>{cameraError&&<div className="off-alert" role="alert">{cameraMessage}</div>}<form className="off-form" onSubmit={e=>{e.preventDefault();if(!busy&&!photoBusy)void find(code);}}><label htmlFor="barcode">{t(lang,'Inserisci il codice a barre','Enter barcode')}</label><div className="off-input-row"><input id="barcode" value={code} onChange={e=>setCode(e.target.value)} inputMode="numeric" autoComplete="off" placeholder="3017620422003"/><button className="primary" disabled={busy||photoBusy} type="submit"><Search size={18}/>{t(lang,'Cerca','Search')}</button></div></form><button className="text-button" disabled={busy||photoBusy} onClick={()=>void find('3017620422003')}>{t(lang,'Prova un codice di esempio reale','Try a real example barcode')}</button></section>{busy&&<div className="panel off-loading" role="status"><LoaderCircle size={23}/>{t(lang,'Ricerca nel database…','Looking up product…')}</div>}{error!==null&&<div className="off-alert" role="alert">{errorText(lang,error)}</div>}{product&&<ProductCard p={product} lang={lang}/>}<Attribution lang={lang}/></>
}
export function FoodExplorer({lang}:{lang:Lang}){
 const [query,setQuery]=useState(''),[products,setProducts]=useState<Product[]|null>(null),[selected,setSelected]=useState<Product|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState<unknown>(null);const request=useRequest();
 async function run(){const q=query.trim();if(q.length<2)return;request.current?.abort();const ac=new AbortController();request.current=ac;setBusy(true);setError(null);setSelected(null);setProducts(null);const timer=window.setTimeout(()=>ac.abort('timeout'),20000);try{const result=await searchFood(q,ac.signal,lang);if(request.current===ac&&!ac.signal.aborted)setProducts(result);}catch(e){if(request.current===ac&&(!ac.signal.aborted||ac.signal.reason==='timeout'))setError(e);}finally{clearTimeout(timer);if(request.current===ac&&(!ac.signal.aborted||ac.signal.reason==='timeout'))setBusy(false);}}
 return <>
  <form className="panel off-form" onSubmit={e=>{e.preventDefault();void run()}}>
   <label htmlFor="food-search">{t(lang,'Nome, alimento o marca','Name, food or brand')}</label>
   <div className="off-input-row">
    <input id="food-search" value={query} onChange={e=>setQuery(e.target.value)} maxLength={100} placeholder={t(lang,'Es. pasta, latte, biscotti…','E.g. pasta, milk, biscuits…')}/>
    <button type="submit" className="primary" disabled={busy||query.trim().length<2}><Search size={18}/>{t(lang,'Cerca','Search')}</button>
   </div>
   <small>{t(lang,'La ricerca si avvia solo quando premi Cerca.','Search starts only when you press Search.')}</small>
  </form>
  {busy&&<div className="panel off-loading" role="status"><LoaderCircle size={23}/>{t(lang,'Ricerca in corso…','Searching…')}</div>}
  {error!==null&&<div className="off-alert" role="alert">
   {errorText(lang,error)}
   {error instanceof ApiError&&error.kind==='unavailable'&&<a className="off-source" href={`https://world.openfoodfacts.org/search?query=${encodeURIComponent(query.trim())}`} target="_blank" rel="noreferrer">{t(lang,'Apri la ricerca sul sito Open Food Facts','Open the search on Open Food Facts')}</a>}
  </div>}
  {selected&&<><button className="off-secondary" onClick={()=>setSelected(null)}>{t(lang,'Torna ai risultati','Back to results')}</button><ProductCard p={selected} lang={lang}/></>}
  {!selected&&products!==null&&<>
   <h2>{t(lang,'Risultati','Results')} ({products.length})</h2>
   {!products.length&&<p>{t(lang,'Nessun prodotto trovato. Prova un altro termine.','No products found. Try another term.')}</p>}
   <div className="catalog">{products.map((p,i)=><button type="button" className="panel off-result" key={`${p.code}-${i}`} onClick={()=>{setSelected(p);window.scrollTo({top:0,behavior:'smooth'})}}><ProductImage p={p}/><strong>{productName(p,lang)}</strong><small>{p.brands||p.quantity||p.code}</small><span className="off-source">{t(lang,'Valori nutrizionali','Nutrition facts')}</span></button>)}</div>
  </>}
  <Attribution lang={lang}/>
 </>
}
