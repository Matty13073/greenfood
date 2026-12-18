import {emptyPantryData,normalizePantryData,type PantryData} from './pantryData';

export type GoogleSession={email:string;accessToken:string};
type TokenResponse={access_token?:string;error?:string;error_description?:string};
type TokenClient={requestAccessToken:(options:{prompt:string})=>void};
type GoogleIdentity={
 accounts:{oauth2:{
  initTokenClient:(options:{client_id:string;scope:string;callback:(response:TokenResponse)=>void;error_callback:(error:{type:string;message?:string})=>void})=>TokenClient;
 }};
};
declare global{interface Window{google?:GoogleIdentity}}

const CLIENT_ID=import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()||'';
const OAUTH_SCOPE='openid email https://www.googleapis.com/auth/drive.appdata';
const DATA_FILE_NAME='greenfood-private-pantry-v2.json';
const DRIVE_API='https://www.googleapis.com/drive/v3';
let scriptPromise:Promise<void>|null=null;
export const isGoogleSignInConfigured=CLIENT_ID.length>0;

function loadIdentityServices():Promise<void>{
 if(window.google?.accounts.oauth2)return Promise.resolve();
 if(scriptPromise)return scriptPromise;
 const loading=new Promise<void>((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='https://accounts.google.com/gsi/client';
  script.async=true;
  script.defer=true;
  script.onload=()=>window.google?.accounts.oauth2?resolve():reject(new Error('Google Identity Services did not initialize.'));
  script.onerror=()=>reject(new Error('Could not load Google Identity Services.'));
  document.head.appendChild(script);
 });
 scriptPromise=loading.catch((error:unknown)=>{scriptPromise=null;throw error;});
 return scriptPromise;
}

export async function signInWithGoogle():Promise<GoogleSession>{
 if(!CLIENT_ID)throw new Error('Google sign-in is not configured. Set VITE_GOOGLE_CLIENT_ID and restart Vite.');
 await loadIdentityServices();
 return new Promise((resolve,reject)=>{
  const client=window.google!.accounts.oauth2.initTokenClient({
   client_id:CLIENT_ID,
   scope:OAUTH_SCOPE,
   callback:async response=>{
    if(!response.access_token){reject(new Error(response.error_description||response.error||'Google did not return an access token.'));return;}
    try{
     const profile=await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:`Bearer ${response.access_token}`}});
     if(!profile.ok)throw new Error(`Google account lookup failed (${profile.status}).`);
     const user=await profile.json() as {email?:unknown};
     if(typeof user.email!=='string'||!user.email)throw new Error('Google did not return an email address.');
     resolve({email:user.email,accessToken:response.access_token});
    }catch(error){reject(error);}
   },
   error_callback:error=>reject(new Error(error.message||`Google sign-in was ${error.type}.`))
  });
  client.requestAccessToken({prompt:'select_account'});
 });
}

async function driveRequest(url:string,session:GoogleSession,init:RequestInit={}):Promise<Response>{
 const response=await fetch(url,{...init,headers:{Authorization:`Bearer ${session.accessToken}`,...init.headers}});
 if(!response.ok){
  let detail='';
  try{const body=await response.json() as {error?:{message?:string}};detail=body.error?.message||'';}catch{/* Keep the HTTP status when the API response is not JSON. */}
  throw new Error(`Google Drive request failed (${response.status})${detail?`: ${detail}`:''}.`);
 }
 return response;
}

type DriveFile={id:string};
export type DrivePantry={fileId:string|null;data:PantryData};

export async function readDrivePantry(session:GoogleSession):Promise<DrivePantry>{
 const query=new URLSearchParams({spaces:'appDataFolder',pageSize:'100',orderBy:'modifiedTime desc',fields:'files(id,name)'});
 query.set('q',`name = '${DATA_FILE_NAME}' and trashed = false`);
 const listing=await driveRequest(`${DRIVE_API}/files?${query}`,session);
 const result=await listing.json() as {files?:DriveFile[]};
 const file=result.files?.[0];
 if(!file)return {fileId:null,data:emptyPantryData()};
 const content=await driveRequest(`${DRIVE_API}/files/${encodeURIComponent(file.id)}?alt=media`,session);
 return {fileId:file.id,data:normalizePantryData(await content.json() as unknown)};
}

export async function writeDrivePantry(session:GoogleSession,fileId:string|null,data:PantryData):Promise<string>{
 const payload=JSON.stringify(normalizePantryData(data));
 if(fileId){
  await driveRequest(`https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media`,session,{
   method:'PATCH',headers:{'Content-Type':'application/json'},body:payload
  });
  return fileId;
 }
 const boundary=`greenfood_${Math.random().toString(36).slice(2)}`;
 const metadata=JSON.stringify({name:DATA_FILE_NAME,mimeType:'application/json',parents:['appDataFolder']});
 const body=`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${payload}\r\n--${boundary}--`;
 const created=await driveRequest('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',session,{
  method:'POST',headers:{'Content-Type':`multipart/related; boundary=${boundary}`},body
 });
 const result=await created.json() as {id?:string};
 if(!result.id)throw new Error('Google Drive created a file without returning its ID.');
 return result.id;
}
