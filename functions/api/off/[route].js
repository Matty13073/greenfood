// Cloudflare Pages Function. Keeps API traffic same-origin and identifies GreenFood to OFF.
const fields='code,product_name,product_name_it,product_name_en,brands,quantity,image_front_url,image_front_small_url,categories,categories_tags,ingredients_text,ingredients_text_it,ingredients_text_en,allergens,allergens_tags,nutriscore_grade,nutrition_grades,nutriments';
const error=(status,message)=>Response.json({error:message},{status});
export async function onRequestGet({request,params}) {
 const url=new URL(request.url); let upstream;
 if(params.route==='product'){
  const code=url.searchParams.get('code')||'';
  if(!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(code))return error(400,'Invalid code');
  upstream=new URL(`https://world.openfoodfacts.org/api/v2/product/${code}.json`);upstream.searchParams.set('fields',fields);
 }else if(params.route==='search'){
  const q=(url.searchParams.get('q')||'').trim();if(q.length<2||q.length>100)return error(400,'Invalid query');
  upstream=new URL('https://world.openfoodfacts.org/cgi/search.pl');upstream.search=new URLSearchParams({search_terms:q,json:'1',page_size:'100',fields}).toString();
 }else return error(404,'Unknown endpoint');
 try{
  const response=await fetch(upstream,{headers:{'User-Agent':`GreenFood/3.0 (${url.origin})`,Accept:'application/json'},cf:{cacheTtlByStatus:{'200-299':300,'404':30,'429':0,'500-599':0},cacheEverything:true}});
  return new Response(response.body,{status:response.status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':response.ok?'public, max-age=120':'no-store'}});
 }catch{return error(502,'Open Food Facts unavailable');}
}
