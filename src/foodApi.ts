export type Product = {
 code?: string; product_name?: string; product_name_it?: string; product_name_en?: string;
 brands?: string; quantity?: string; image_front_url?: string; image_front_small_url?: string;
 categories?: string; categories_tags?: string[];
 ingredients_text?: string; ingredients_text_it?: string; ingredients_text_en?: string;
 allergens?: string; allergens_tags?: string[]; nutriscore_grade?: string; nutrition_grades?: string;
 nutriments?: Record<string, unknown>;
};
export const fields = 'code,product_name,product_name_it,product_name_en,brands,quantity,image_front_url,image_front_small_url,categories,categories_tags,ingredients_text,ingredients_text_it,ingredients_text_en,allergens,allergens_tags,nutriscore_grade,nutrition_grades,nutriments';
export const validCode = (code:string) => /^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(code);
export class ApiError extends Error {constructor(public kind:'missing'|'rate'|'network'|'unavailable'|'invalid'){super(kind)}}
const cache = new Map<string,{time:number,value:unknown}>();
async function request<T>(path:string, signal:AbortSignal):Promise<T>{
 const cached=cache.get(path);if(cached&&Date.now()-cached.time<300000)return cached.value as T;
 const response=await fetch(path,{signal,headers:{Accept:'application/json'}});
 if(response.status===429)throw new ApiError('rate');
 if(response.status===404)throw new ApiError('missing');
 if(response.status>=500)throw new ApiError('unavailable');
 if(!response.ok)throw new ApiError('network');
 const contentType=response.headers.get('content-type')||'';
 if(!contentType.includes('json'))throw new ApiError('network');
 let value:T;
 try{value=await response.json() as T;}catch{throw new ApiError('network');}
 if(cache.size>=100)cache.delete(cache.keys().next().value!);
 cache.set(path,{time:Date.now(),value});return value;
}
export async function lookup(code:string,signal:AbortSignal):Promise<Product>{
 if(!validCode(code))throw new ApiError('invalid');
 const data=await request<{status:number;product?:Product}>(`/api/off/product?code=${encodeURIComponent(code)}`,signal);
 if(data.status!==1||!data.product)throw new ApiError('missing');
 return {...data.product,code:data.product.code||code};
}
export async function searchFood(query:string,signal:AbortSignal,lang:'it'|'en'='it'):Promise<Product[]>{
 const data=await request<{products?:Product[]}>(`/api/off/search?q=${encodeURIComponent(query)}`,signal);
 if(!Array.isArray(data.products))throw new ApiError('network');return rankSearchProducts(data.products,query,lang);
}
export function rankSearchProducts(products:Product[],query:string,lang:'it'|'en'='it'):Product[]{
 const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const phrase=normalize(query),tokens=phrase.split(/\s+/).filter(Boolean);
 const pastaShapes=new Set(['spaghetti','spaghettini','penne','fusilli','linguine','fettuccine','tagliatelle','lasagne','lasagna','macaroni','maccheroni','rigatoni','farfalle','tortellini','ravioli','vermicelli','bucatini','conchiglie','orecchiette','pipe','rotini','orzo']);
 const tomatoTerms=new Set(['pomodoro','pomodori','tomato','tomatoes','tomate','tomates']);
 const productTypeAliases:Record<string,string[]>={pasta:['pasta','pastas',...pastaShapes],pastas:['pasta','pastas',...pastaShapes],pizza:['pizza','pizzas','pizze'],pizze:['pizza','pizzas','pizze'],tonno:['tonno','tonni','tuna','tunas'],tuna:['tonno','tonni','tuna','tunas'],latte:['latte','milk','milks'],milk:['latte','milk','milks'],mozzarella:['mozzarella','mozzarellas'],mozzerella:['mozzarella','mozzarellas']};
 const aliasesFor=(token:string)=>productTypeAliases[token]||[token];
 const isTomatoProduct=(product:Product,name:string)=>{
  if(/\b(gusto|flavor|flavour|crostini|chips|snack|crackers|tortilla|seasoning)\b/.test(name))return false;
  const categories=(product.categories_tags||[]).map(tag=>normalize(tag.replace(/^[a-z]{2}:/,'')));
  if(categories.some(category=>tomatoTerms.has(category)))return true;
  const hasTomato=tomatoTerms.size>0&&name.split(' ').some(word=>tomatoTerms.has(word));
  const wholeTomatoes=/^(pomodoro|pomodori|tomato|tomatoes|tomate|tomates)\b/.test(name)||/^(fresh|freschi|fresco|frescas|frescos)\s+(tomato|tomatoes|pomodoro|pomodori|tomate|tomates)\b/.test(name);
  const preparation=/\b(passata|polpa|pelati|pelato|salsa|sugo|puree|paste|sauce|peeled|crushed|diced|canned|pezzi)\b/.test(name);
  return wholeTomatoes||(preparation&&hasTomato);
 };
 const containsTomatoTerm=(name:string)=>name.split(' ').some(word=>tomatoTerms.has(word));
 const matchesNameToken=(token:string,name:string)=>aliasesFor(token).some(alias=>name.split(' ').includes(alias))||(tomatoTerms.has(token)&&containsTomatoTerm(name));
 const tomatoQuery=tokens.some(token=>tomatoTerms.has(token));
 const matches=products.map((product,index)=>{
  const name=normalize(productName(product,lang));
  const brand=normalize(product.brands||'');
  if(tomatoQuery&&!isTomatoProduct(product,name))return null;
  const categories=[...(product.categories_tags||[]).map(tag=>normalize(tag.replace(/^[a-z]{2}:/,''))),...(product.categories||'').split(',').map(normalize)];
  const mainToken=tokens.find(token=>!brand.split(' ').includes(token));
  if(mainToken){
   if(tomatoTerms.has(mainToken)){if(!isTomatoProduct(product,name))return null;}
   else{
    const aliases=aliasesFor(mainToken),nameHead=name.split(' ')[0];
    const startsWithType=aliases.includes(nameHead);
    const categoryAliases=mainToken==='pizza'||mainToken==='pizze'
     ?['pizza','pizzas','pizze','frozen pizza','frozen pizzas']
     :mainToken==='tonno'||mainToken==='tuna'
      ?['tonno','tonni','tuna','tunas','canned tuna','canned tuna fish','tonno in scatola']
      :mainToken==='mozzarella'||mainToken==='mozzerella'
       ?['mozzarella','mozzarellas','mozzarella cheese','fresh mozzarella']
        :mainToken==='latte'||mainToken==='milk'
         ?['latte','milk','milks','fresh milk','whole milk','semi skimmed milk','skimmed milk','dairy milk','lactose free milk','milk products']
       :aliases;
    const categorizedAsType=categories.some(category=>categoryAliases.includes(category));
    if(!startsWithType&&!categorizedAsType)return null;
    if((mainToken==='tonno'||mainToken==='tuna')&&/\b(fresco|fresh|trancio|steak)\b/.test(name))return null;
    if((mainToken==='tonno'||mainToken==='tuna')&&/\b(pizza|pasta|sandwich|panino|salad|insalata)\b/.test(name))return null;
    if((mainToken==='mozzarella'||mainToken==='mozzerella')&&/\b(pizza|sandwich|panino|snack|sticks|crostini)\b/.test(name))return null;
   }
  }
  const nameMatches=tokens.every(token=>matchesNameToken(token,name));
  const nameCoverage=tokens.filter(token=>matchesNameToken(token,name)).length;
  const brandCoverage=tokens.filter(token=>brand.split(' ').includes(token)).length;
  if(!tokens.every(token=>matchesNameToken(token,name)||brand.split(' ').includes(token)))return null;
  const score=name===phrase?120:name.startsWith(phrase)?110:name.includes(phrase)?100:nameMatches?90+nameCoverage:brandCoverage>0?50+nameCoverage:30;
  return {product,index,score,nameMatches};
 }).filter((result):result is {product:Product;index:number;score:number;nameMatches:boolean}=>result!==null);
 const nameMatches=matches.filter(result=>result.nameMatches);
 return (nameMatches.length?nameMatches:matches)
  .sort((a,b)=>b.score-a.score||a.index-b.index)
  .map(result=>result.product);
}
export function productName(p:Product,lang:'it'|'en'){return (lang==='it'?p.product_name_it:p.product_name_en)||p.product_name||p.product_name_en||p.product_name_it|| (lang==='it'?'Prodotto senza nome':'Unnamed product');}
export function numberValue(p:Product,key:string):number|null {const v=p.nutriments?.[key]; if(typeof v!=='number' && (typeof v!=='string'||!v.trim()))return null;const n=Number(v);return Number.isFinite(n)&&n>=0?n:null;}
