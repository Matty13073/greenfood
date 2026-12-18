import type {Pair} from './data';
import type {Recipe,RecipeIngredient} from './recipeMatching';

type MealDatabaseResponse={meals?:unknown};

const ingredientAliases:Record<string,string[]>={
 chicken:['pollo'],egg:['uovo','uova'],eggs:['uovo','uova'],tomato:['pomodoro','pomodori'],tomatoes:['pomodoro','pomodori'],
 zucchini:['zucchina','zucchine'],courgette:['zucchina','zucchine'],potato:['patata','patate'],potatoes:['patata','patate'],
 onion:['cipolla','cipolle'],garlic:['aglio'],milk:['latte'],cheese:['formaggio','formaggi'],parmesan:['parmigiano'],
 butter:['burro'],cream:['panna'],flour:['farina'],rice:['riso'],peas:['pisello','piselli'],pea:['pisello','piselli'],
 carrot:['carota','carote'],carrots:['carota','carote'],mushroom:['fungo','funghi'],mushrooms:['fungo','funghi'],
 spinach:['spinaci'],bread:['pane'],lemon:['limone'],lemonjuice:['succo di limone'],oliveoil:['olio d oliva'],
 beef:['manzo'],pork:['maiale'],fish:['pesce'],salmon:['salmone'],bacon:['pancetta'],
 shrimp:['gamberetti','gambero','gamberi'],prawns:['gamberetti','gambero','gamberi']
};

export function localizeMealName(name:string):Pair{
 const normalized=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().replace(/[^a-z0-9]+/g,'').trim();
 const translations:Record<string,Pair>={
  gambasalajillo:['Gamberetti all’aglio','Garlic shrimp'],
  arrozcongambasycalamar:['Riso con gamberetti e calamari','Rice with shrimp and calamari'],
  gamasalajillo:['Gamberetti all’aglio','Garlic shrimp'],
  jamaicanpeppershrimp:['Gamberetti piccanti alla giamaicana','Jamaican pepper shrimp'],
  napacabbagewithdriedshrimp:['Cavolo cinese con gamberetti secchi','Napa cabbage with dried shrimp'],
  shrimpwithsnowpeas:['Gamberetti con piselli mangiatutto','Shrimp with snow peas'],
  jamaicancurryshrimprecipe:['Gamberetti al curry alla giamaicana','Jamaican curry shrimp'],
  shrimpchowfun:['Noodles di riso ai gamberetti','Shrimp chow fun'],
  singaporenoodleswithshrimp:['Noodles di Singapore ai gamberetti','Singapore noodles with shrimp']
 };
 return translations[normalized]??[name,name];
}

export function localizeIngredientName(label:string):Pair{
 const normalized=label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().replace(/[^a-z0-9]+/g,'');
 const translations:Array<[RegExp,Pair]>=[
  [/prawn|shrimp|gamba/,['Gamberetti','Shrimp']],
  [/garlic|ajo/,['Aglio','Garlic']],
  [/oliveoil|aceite/,['Olio d’oliva','Olive oil']],
  [/cayenne|chilli|peppers/,['Peperoncino','Chili pepper']],
  [/parsley|perejil/,['Prezzemolo','Parsley']],
  [/rice|arroz/,['Riso','Rice']],
  [/whitewine|vinoblanco/,['Vino bianco','White wine']],
  [/tomatopuree|tomate/,['Passata di pomodoro','Tomato purée']],
  [/calamar|squid/,['Calamari','Squid']],
  [/saffron|azafran/,['Zafferano','Saffron']],
  [/flour|harina/,['Farina','Flour']],
  [/butter|mantequilla/,['Burro','Butter']],
  [/milk|leche/,['Latte','Milk']],
  [/onion|cebolla/,['Cipolla','Onion']],
  [/pepper|pimienta/,['Pepe','Pepper']],
  [/salt|sal/,['Sale','Salt']]
 ];
 const match=translations.find(([pattern])=>pattern.test(normalized));
 return match?match[1]:[label,label];
}

function stringValue(value:unknown):string{return typeof value==='string'?value.trim():'';}
function safeSourceUrl(source:string,id:string):string{
 try{
  const parsed=new URL(source);
  if(parsed.protocol==='https:'||parsed.protocol==='http:')return parsed.href;
 }catch{/* Use the recipe site's canonical page for missing or invalid source URLs. */}
 return `https://www.themealdb.com/meal/${encodeURIComponent(id)}`;
}

function toRecipe(value:unknown):Recipe|null{
 if(!value||typeof value!=='object')return null;
 const meal=value as Record<string,unknown>;
 const id=stringValue(meal.idMeal),name=stringValue(meal.strMeal);
 if(!id||!name)return null;
 const ingredients:RecipeIngredient[]=[];
 for(let index=1;index<=20;index++){
  const label=stringValue(meal[`strIngredient${index}`]);
  if(!label)continue;
  const measure=stringValue(meal[`strMeasure${index}`]);
  const normalized=label.toLocaleLowerCase().replace(/[^a-z]/g,'');
  const aliases=ingredientAliases[normalized]??[];
  const displayName=localizeIngredientName(label);
  ingredients.push({name:displayName,keywords:[label,...aliases,...displayName],...(measure?{amount:[measure,measure] as Pair}:{})});
 }
 if(!ingredients.length)return null;
 const idSuffix=stringValue(meal.idMeal);
 return {
  id:`themealdb-${idSuffix}`,
  name:localizeMealName(name),
  emoji:'🍽️',
  theme:'sage',
  time:null,
  ingredients,
  sourceUrl:safeSourceUrl(stringValue(meal.strSource),idSuffix)
 };
}

export function parseMealDatabaseResults(value:unknown):Recipe[]{
 if(!value||typeof value!=='object')throw new Error('Recipe search returned an invalid response.');
 const meals=(value as MealDatabaseResponse).meals;
 if(meals===null||meals===undefined)return [];
 if(!Array.isArray(meals))throw new Error('Recipe search returned an invalid response.');
 return meals.map(toRecipe).filter((recipe):recipe is Recipe=>recipe!==null);
}

export function getRecipeSearchTerms(query:string):string[]{
  const term=query.trim();
  if(term.length<2)return [];
  const translations:Record<string,string[]>={
  gamberetti:['shrimp','prawn'],gambero:['shrimp','prawn'],gamberi:['shrimp','prawn'],
  pomodoro:['tomato'],pomodori:['tomato'],pollo:['chicken'],manzo:['beef'],maiale:['pork'],
  pesce:['fish'],salmone:['salmon'],uovo:['egg'],uova:['egg'],zucchina:['zucchini'],zucchine:['zucchini'],
  latt:['milk'],latte:['milk'],riso:['rice'],pasta:['pasta'],cipolla:['onion'],aglio:['garlic'],
  melanzana:['eggplant'],melanzane:['eggplant'],funghi:['mushroom'],spinaci:['spinach']
 };
 const key=term.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
 const translatedWords=key.split(/\s+/).flatMap(word=>translations[word]??[]);
 return [term,...(translations[key]??[]),...translatedWords].filter((value,index,values)=>values.indexOf(value)==index).map(value=>value.slice(0,80));
}

export async function searchExternalRecipes(query:string,signal:AbortSignal):Promise<Recipe[]>{
 const term=query.trim();
 if(term.length<2)return [];
 for(const searchTerm of getRecipeSearchTerms(term)){
  const endpoint=new URL('https://www.themealdb.com/api/json/v1/1/search.php');
  endpoint.searchParams.set('s',searchTerm);
  const response=await fetch(endpoint,{signal,headers:{Accept:'application/json'}});
  if(!response.ok)throw new Error(`Recipe search failed (${response.status}).`);
  const recipes=parseMealDatabaseResults(await response.json() as unknown);
  if(recipes.length)return recipes;
 }
 return [];
}
