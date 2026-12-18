import type {Lang,Pair} from './data';
import type {PantryItem} from './pantryData';

export type RecipeIngredient={name:Pair;keywords:readonly string[];amount?:Pair};
export type Recipe={id:string;name:Pair;emoji:string;theme:string;time:number|null;ingredients:readonly RecipeIngredient[];sourceUrl?:string;sourceLabel?:string};
export type RecipeMatch={recipe:Recipe;matchedIngredients:RecipeIngredient[];missingIngredients:RecipeIngredient[];matchPercent:number};

function defaultAmount(it:string,en:string):Pair{
 const key=it.toLocaleLowerCase();
 if(/uovo/.test(key)||/egg/.test(en.toLocaleLowerCase()) )return ['2','2'];
 if(/latte|panna|milk|cream/.test(`${key} ${en.toLocaleLowerCase()}`))return ['200 ml','200 ml'];
 if(/olio|olive oil/.test(`${key} ${en.toLocaleLowerCase()}`))return ['30 ml','30 ml'];
 if(/ricotta|gorgonzola|fontina|mozzarella|pecorino|parmigiano|formaggio|cheese/.test(`${key} ${en.toLocaleLowerCase()}`))return ['100 g','100 g'];
 if(/farina|pasta|riso|pisell|zucchin|pomodor|funghi|melanzan|spinac|patat|broccol|lentic|insalat|cetriolo|peperoni|carota|olive/.test(`${key} ${en.toLocaleLowerCase()}`)){
  return ['200 g','200 g'];
 }
 if(/cipolla|limone|basilico|prezzemolo|rosmarino|pane|melanzana|aglio|peperoncino|origano|pinoli/.test(`${key} ${en.toLocaleLowerCase()}`))return ['1','1'];
 if(/pollo|manzo|maiale|pesce|salmone|tonno|gamber|shrimp|prawn|salsiccia|prosciutto|guanciale|pancetta|bacon|pollo/.test(`${key} ${en.toLocaleLowerCase()}`))return ['150 g','150 g'];
 return ['1','1'];
}

const ingredient=(it:string,en:string,...keywords:string[]):RecipeIngredient=>({name:[it,en] as Pair,keywords,amount:defaultAmount(it,en)});
export const ingredientName=(value:RecipeIngredient,lang:Lang)=>value.name[lang==='it'?0:1];

export const recipes:Recipe[]=[
 {id:'zucchini-frittata',name:['Frittata di zucchine','Zucchini frittata'],emoji:'🍳',theme:'gold',time:20,ingredients:[
  ingredient('Uova','Eggs','uovo','uova','egg','eggs'),ingredient('Zucchine','Zucchini','zucchina','zucchine','zucchini','courgette'),ingredient('Latte','Milk','latte','milk')
 ]},
 {id:'tomato-pasta',name:['Pasta al pomodoro','Tomato pasta'],emoji:'🍝',theme:'tomato',time:25,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti','penne'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Aglio','Garlic','aglio','garlic')
 ]},
 {id:'carbonara',name:['Pasta alla carbonara','Spaghetti carbonara'],emoji:'🍝',theme:'tomato',time:20,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti','penne'),ingredient('Uova','Eggs','uovo','uova','egg','eggs'),ingredient('Guanciale','Guanciale','guanciale','pancetta','guanciale'),ingredient('Pecorino','Pecorino cheese','pecorino','pecorino romano','formaggio')
 ],sourceUrl:'https://ricette.giallozafferano.it/Spaghetti-alla-Carbonara.html',sourceLabel:'GialloZafferano'},
 {id:'shrimp-pasta',name:['Pasta ai gamberetti','Shrimp pasta'],emoji:'🍤',theme:'gold',time:25,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti','linguine'),ingredient('Gamberetti','Shrimp','gamberetti','gambero','gamberi','shrimp','prawns','prawn'),ingredient('Aglio','Garlic','aglio','garlic'),ingredient('Pomodorini','Cherry tomatoes','pomodorini','pomodoro','pomodori','cherry tomatoes','tomatoes','tomato'),ingredient('Olio','Olive oil','olio','olio d oliva','olive oil')
 ]},
 {id:'cacio-e-pepe',name:['Cacio e pepe','Cacio e pepe'],emoji:'🍝',theme:'gold',time:15,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti','tonnarelli'),ingredient('Pecorino','Pecorino cheese','pecorino','pecorino romano','formaggio'),ingredient('Pepe','Black pepper','pepe','pepe nero','black pepper')
 ]},
 {id:'amatriciana',name:['Pasta all’amatriciana','Amatriciana pasta'],emoji:'🍝',theme:'tomato',time:30,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti','bucatini'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Guanciale','Guanciale','guanciale','pancetta'),ingredient('Pecorino','Pecorino cheese','pecorino','pecorino romano','formaggio')
 ]},
 {id:'bolognese-pasta',name:['Pasta alla bolognese','Pasta bolognese'],emoji:'🍝',theme:'tomato',time:45,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti','tagliatelle'),ingredient('Manzo','Beef','manzo','beef','macinato'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Cipolla','Onion','cipolla','onion'),ingredient('Carota','Carrot','carota','carote','carrot','carrots')
 ]},
 {id:'pesto-pasta',name:['Pasta al pesto','Pesto pasta'],emoji:'🍝',theme:'sage',time:20,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti','trofie','penne'),ingredient('Basilico','Basil','basilico','basil'),ingredient('Pinoli','Pine nuts','pinoli','pine nuts'),ingredient('Parmigiano','Parmesan','parmigiano','parmesan'),ingredient('Olio','Olive oil','olio','olio d oliva','olive oil')
 ]},
 {id:'lasagna',name:['Lasagna al forno','Lasagna'],emoji:'🍲',theme:'tomato',time:60,ingredients:[
  ingredient('Lasagne','Lasagna sheets','lasagne','lasagna'),ingredient('Manzo','Beef','manzo','beef','macinato'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Parmigiano','Parmesan','parmigiano','parmesan'),ingredient('Latte','Milk','latte','milk')
 ],sourceUrl:'https://ricette.giallozafferano.it/Lasagne-al-forno.html',sourceLabel:'GialloZafferano'},
 {id:'parmigiana',name:['Parmigiana di melanzane','Eggplant parmigiana'],emoji:'🍆',theme:'tomato',time:50,ingredients:[
  ingredient('Melanzane','Eggplants','melanzana','melanzane','eggplant','aubergine'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Mozzarella','Mozzarella','mozzarella'),ingredient('Parmigiano','Parmesan','parmigiano','parmesan')
 ]},
 {id:'margherita-pizza',name:['Pizza Margherita','Margherita pizza'],emoji:'🍕',theme:'tomato',time:40,ingredients:[
  ingredient('Farina','Flour','farina','flour'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Mozzarella','Mozzarella','mozzarella'),ingredient('Basilico','Basil','basilico','basil'),ingredient('Olio','Olive oil','olio','olio d oliva','olive oil')
 ],sourceUrl:'https://ricette.giallozafferano.it/Pizza-Margherita.html',sourceLabel:'GialloZafferano'},
 {id:'marinara-pizza',name:['Pizza marinara','Marinara pizza'],emoji:'🍕',theme:'tomato',time:35,ingredients:[
  ingredient('Farina','Flour','farina','flour'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Aglio','Garlic','aglio','garlic'),ingredient('Olio','Olive oil','olio','olio d oliva','olive oil'),ingredient('Origano','Oregano','origano','oregano')
 ]},
 {id:'diavola-pizza',name:['Pizza diavola','Diavola pizza'],emoji:'🍕',theme:'tomato',time:40,ingredients:[
  ingredient('Farina','Flour','farina','flour'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Mozzarella','Mozzarella','mozzarella'),ingredient('Salame piccante','Spicy salami','salame piccante','salame','salamino','pepperoni')
 ]},
 {id:'quattro-formaggi-pizza',name:['Pizza quattro formaggi','Four-cheese pizza'],emoji:'🍕',theme:'gold',time:40,ingredients:[
  ingredient('Farina','Flour','farina','flour'),ingredient('Mozzarella','Mozzarella','mozzarella'),ingredient('Gorgonzola','Gorgonzola','gorgonzola','blue cheese'),ingredient('Parmigiano','Parmesan','parmigiano','parmesan'),ingredient('Fontina','Fontina','fontina')
 ]},
 {id:'capricciosa-pizza',name:['Pizza capricciosa','Capricciosa pizza'],emoji:'🍕',theme:'tomato',time:45,ingredients:[
  ingredient('Farina','Flour','farina','flour'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Mozzarella','Mozzarella','mozzarella'),ingredient('Funghi','Mushrooms','fungo','funghi','mushroom','mushrooms'),ingredient('Prosciutto','Ham','prosciutto','ham'),ingredient('Carciofi','Artichokes','carciofo','carciofi','artichoke','artichokes'),ingredient('Olive','Olives','olive','olives')
 ]},
 {id:'prosciutto-funghi-pizza',name:['Pizza prosciutto e funghi','Ham and mushroom pizza'],emoji:'🍕',theme:'gold',time:40,ingredients:[
  ingredient('Farina','Flour','farina','flour'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Mozzarella','Mozzarella','mozzarella'),ingredient('Prosciutto','Ham','prosciutto','ham'),ingredient('Funghi','Mushrooms','fungo','funghi','mushroom','mushrooms')
 ]},
 {id:'ortolana-pizza',name:['Pizza ortolana','Vegetable pizza'],emoji:'🍕',theme:'sage',time:40,ingredients:[
  ingredient('Farina','Flour','farina','flour'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Mozzarella','Mozzarella','mozzarella'),ingredient('Zucchine','Zucchini','zucchina','zucchine','zucchini','courgette'),ingredient('Melanzane','Eggplants','melanzana','melanzane','eggplant','aubergine'),ingredient('Peperoni','Bell peppers','peperone','peperoni','bell pepper','peppers')
 ]},
 {id:'tonno-cipolla-pizza',name:['Pizza tonno e cipolla','Tuna and onion pizza'],emoji:'🍕',theme:'tomato',time:40,ingredients:[
  ingredient('Farina','Flour','farina','flour'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Mozzarella','Mozzarella','mozzarella'),ingredient('Tonno','Tuna','tonno','tuna'),ingredient('Cipolla','Onion','cipolla','onion')
 ]},
 {id:'puttanesca-pasta',name:['Pasta alla puttanesca','Puttanesca pasta'],emoji:'🍝',theme:'tomato',time:25,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti','linguine'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Olive','Olives','olive','olives'),ingredient('Capperi','Capers','capperi','capers'),ingredient('Aglio','Garlic','aglio','garlic')
 ],sourceUrl:'https://ricette.giallozafferano.it/Spaghetti-alla-puttanesca.html',sourceLabel:'GialloZafferano'},
 {id:'arrabbiata-pasta',name:['Pasta all’arrabbiata','Arrabbiata pasta'],emoji:'🌶️',theme:'tomato',time:25,ingredients:[
  ingredient('Pasta','Pasta','pasta','penne','rigatoni'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Peperoncino','Chili pepper','peperoncino','chili','chilli'),ingredient('Aglio','Garlic','aglio','garlic')
 ]},
 {id:'aglio-olio-pasta',name:['Spaghetti aglio e olio','Spaghetti with garlic and oil'],emoji:'🍝',theme:'gold',time:15,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti'),ingredient('Aglio','Garlic','aglio','garlic'),ingredient('Olio','Olive oil','olio','olio d oliva','olive oil'),ingredient('Peperoncino','Chili pepper','peperoncino','chili','chilli')
 ]},
 {id:'limone-pasta',name:['Pasta al limone','Lemon pasta'],emoji:'🍋',theme:'gold',time:20,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti','linguine'),ingredient('Limone','Lemon','limone','lemon'),ingredient('Parmigiano','Parmesan','parmigiano','parmesan'),ingredient('Panna','Cream','panna','cream')
 ]},
 {id:'norma-pasta',name:['Pasta alla norma','Pasta alla norma'],emoji:'🍆',theme:'tomato',time:30,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti','maccheroni'),ingredient('Melanzane','Eggplants','melanzana','melanzane','eggplant','aubergine'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Ricotta salata','Salted ricotta','ricotta salata','ricotta','ricotta cheese'),ingredient('Basilico','Basil','basilico','basil')
 ],sourceUrl:'https://www.fattoincasadabenedetta.it/ricetta/pasta-alla-norma/',sourceLabel:'Fatto in casa da Benedetta'},
 {id:'vongole-pasta',name:['Spaghetti alle vongole','Spaghetti with clams'],emoji:'🍝',theme:'sage',time:30,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti'),ingredient('Vongole','Clams','vongole','clams'),ingredient('Aglio','Garlic','aglio','garlic'),ingredient('Prezzemolo','Parsley','prezzemolo','parsley'),ingredient('Olio','Olive oil','olio','olio d oliva','olive oil')
 ]},
 {id:'broccoli-sausage-pasta',name:['Pasta broccoli e salsiccia','Broccoli and sausage pasta'],emoji:'🍝',theme:'sage',time:30,ingredients:[
  ingredient('Pasta','Pasta','pasta','orecchiette','penne'),ingredient('Broccoli','Broccoli','broccoli'),ingredient('Salsiccia','Sausage','salsiccia','sausage'),ingredient('Aglio','Garlic','aglio','garlic')
 ]},
 {id:'salmon-pasta',name:['Pasta al salmone','Salmon pasta'],emoji:'🐟',theme:'gold',time:25,ingredients:[
  ingredient('Pasta','Pasta','pasta','penne','fusilli'),ingredient('Salmone','Salmon','salmone','salmon'),ingredient('Panna','Cream','panna','cream'),ingredient('Limone','Lemon','limone','lemon')
 ]},
 {id:'spinach-ricotta-pasta',name:['Pasta ricotta e spinaci','Pasta with ricotta and spinach'],emoji:'🍝',theme:'sage',time:25,ingredients:[
  ingredient('Pasta','Pasta','pasta','penne','rigatoni'),ingredient('Ricotta','Ricotta','ricotta'),ingredient('Spinaci','Spinach','spinaci','spinach'),ingredient('Parmigiano','Parmesan','parmigiano','parmesan')
 ]},
 {id:'caprese',name:['Insalata caprese','Caprese salad'],emoji:'🍅',theme:'gold',time:10,ingredients:[
  ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Mozzarella','Mozzarella','mozzarella'),ingredient('Basilico','Basil','basilico','basil'),ingredient('Olio','Olive oil','olio','olio d oliva','olive oil')
 ]},
 {id:'bruschetta',name:['Bruschetta','Bruschetta'],emoji:'🥖',theme:'gold',time:12,ingredients:[
  ingredient('Pane','Bread','pane','bread'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Aglio','Garlic','aglio','garlic'),ingredient('Olio','Olive oil','olio','olio d oliva','olive oil')
 ]},
 {id:'minestrone',name:['Minestrone','Minestrone soup'],emoji:'🥣',theme:'sage',time:40,ingredients:[
  ingredient('Zucchine','Zucchini','zucchina','zucchine','zucchini','courgette'),ingredient('Piselli','Peas','pisello','piselli','pea','peas'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Cipolla','Onion','cipolla','onion'),ingredient('Carota','Carrot','carota','carote','carrot','carrots')
 ]},
 {id:'lentil-soup',name:['Zuppa di lenticchie','Lentil soup'],emoji:'🥣',theme:'sage',time:35,ingredients:[
  ingredient('Lenticchie','Lentils','lenticchia','lenticchie','lentils'),ingredient('Cipolla','Onion','cipolla','onion'),ingredient('Carota','Carrot','carota','carote','carrot','carrots'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes')
 ]},
 {id:'mushroom-risotto',name:['Risotto ai funghi','Mushroom risotto'],emoji:'🍚',theme:'sage',time:35,ingredients:[
  ingredient('Riso','Rice','riso','rice'),ingredient('Funghi','Mushrooms','fungo','funghi','mushroom','mushrooms'),ingredient('Cipolla','Onion','cipolla','onion'),ingredient('Parmigiano','Parmesan','parmigiano','parmesan'),ingredient('Latte','Milk','latte','milk')
 ]},
 {id:'chicken-cacciatore',name:['Pollo alla cacciatora','Chicken cacciatore'],emoji:'🍗',theme:'tomato',time:45,ingredients:[
  ingredient('Pollo','Chicken','pollo','chicken'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Cipolla','Onion','cipolla','onion'),ingredient('Funghi','Mushrooms','fungo','funghi','mushroom','mushrooms'),ingredient('Aglio','Garlic','aglio','garlic')
 ]},
 {id:'roast-chicken',name:['Pollo arrosto','Roasted chicken'],emoji:'🍗',theme:'gold',time:50,ingredients:[
  ingredient('Pollo','Chicken','pollo','chicken'),ingredient('Patate','Potatoes','patata','patate','potato','potatoes'),ingredient('Limone','Lemon','limone','lemon'),ingredient('Aglio','Garlic','aglio','garlic')
 ]},
 {id:'baked-potatoes',name:['Patate al forno','Baked potatoes'],emoji:'🥔',theme:'gold',time:40,ingredients:[
  ingredient('Patate','Potatoes','patata','patate','potato','potatoes'),ingredient('Olio','Olive oil','olio','olio d oliva','olive oil'),ingredient('Rosmarino','Rosemary','rosmarino','rosemary'),ingredient('Aglio','Garlic','aglio','garlic')
 ]},
 {id:'tuna-pasta',name:['Pasta al tonno','Tuna pasta'],emoji:'🍝',theme:'tomato',time:25,ingredients:[
  ingredient('Pasta','Pasta','pasta','spaghetti','penne'),ingredient('Tonno','Tuna','tonno','tuna'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Aglio','Garlic','aglio','garlic')
 ]},
 {id:'fresh-salad',name:['Insalata mista','Fresh salad'],emoji:'🥗',theme:'sage',time:10,ingredients:[
  ingredient('Insalata','Lettuce','insalata','lettuce','lattuga'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Cetriolo','Cucumber','cetriolo','cucumber'),ingredient('Olio','Olive oil','olio','olio d oliva','olive oil')
 ]},
 {id:'vegetable-soup',name:['Zuppa di verdure','Vegetable soup'],emoji:'🥣',theme:'sage',time:35,ingredients:[
  ingredient('Zucchine','Zucchini','zucchina','zucchine','zucchini','courgette'),ingredient('Piselli','Peas','pisello','piselli','pea','peas'),ingredient('Pomodori','Tomatoes','pomodoro','pomodori','tomato','tomatoes'),ingredient('Cipolla','Onion','cipolla','onion')
 ]},
 {id:'pea-risotto',name:['Risotto ai piselli','Pea risotto'],emoji:'🍚',theme:'sage',time:30,ingredients:[
  ingredient('Riso','Rice','riso','rice'),ingredient('Piselli','Peas','pisello','piselli','pea','peas'),ingredient('Latte','Milk','latte','milk')
 ]},
 {id:'pancakes',name:['Pancake semplici','Simple pancakes'],emoji:'🥞',theme:'gold',time:20,ingredients:[
  ingredient('Uova','Eggs','uovo','uova','egg','eggs'),ingredient('Latte','Milk','latte','milk'),ingredient('Farina','Flour','farina','flour')
 ]},
 {id:'zucchini-omelette',name:['Frittata di zucchine e piselli','Zucchini and pea omelette'],emoji:'🥘',theme:'tomato',time:22,ingredients:[
  ingredient('Uova','Eggs','uovo','uova','egg','eggs'),ingredient('Zucchine','Zucchini','zucchina','zucchine','zucchini','courgette'),ingredient('Piselli','Peas','pisello','piselli','pea','peas')
 ]}
];

function normalize(value:string):string{
 return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
}

function containsIngredient(foodName:string,keyword:string):boolean{
 const food=normalize(foodName),term=normalize(keyword);
 return Boolean(food&&term&&(` ${food} `).includes(` ${term} `));
}

type ParsedQuantity={value:number;unit:'g'|'ml'|'count'};

function parseQuantity(value:string):ParsedQuantity|null{
 const match=value.trim().match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|l|litri?|ml|pz|pezzi?|pieces?|uova?|pcs|confezioni?|bottiglie?|tazze?)?/i);
 if(!match)return null;
 const amount=Number(match[1].replace(',','.'));
 if(!Number.isFinite(amount))return null;
 const raw=(match[2]||'').toLocaleLowerCase();
 if(raw==='kg')return {value:amount*1000,unit:'g'};
 if(raw==='g')return {value:amount,unit:'g'};
 if(raw==='l'||raw==='litro'||raw==='litri'||raw==='liters'||raw==='liter')return {value:amount*1000,unit:'ml'};
 if(raw==='ml')return {value:amount,unit:'ml'};
 return {value:amount,unit:'count'};
}

function pantryItemForIngredient(pantry:readonly Pick<PantryItem,'name'|'quantity'>[],ingredient:RecipeIngredient):Pick<PantryItem,'name'|'quantity'>|undefined{
 const names=[...ingredient.name,...ingredient.keywords];
 return pantry.find(food=>names.some(name=>containsIngredient(food.name,name)));
}

function amountLabel(ingredient:RecipeIngredient,lang:Lang):string{
 if(!ingredient.amount)return '';
 return ingredient.amount[lang==='it'?0:1];
}

function formatMissing(required:ParsedQuantity,missing:number):string{
 if(required.unit==='g')return `${Math.ceil(missing)} g`;
 if(required.unit==='ml')return `${Math.ceil(missing)} ml`;
 return `${Math.ceil(missing)}`;
}

export function pantryIngredientAmountText(pantry:readonly Pick<PantryItem,'name'|'quantity'>[],ingredient:RecipeIngredient,lang:Lang):string{
 const item=pantryItemForIngredient(pantry,ingredient);
 if(!item)return '';
 return item.quantity.trim();
}

export function pantryIngredientMissingQuantityText(pantry:readonly Pick<PantryItem,'name'|'quantity'>[],ingredient:RecipeIngredient):string|null{
 const item=pantryItemForIngredient(pantry,ingredient);
 if(!ingredient.amount)return null;
 const required=parseQuantity(amountLabel(ingredient,'it'));
 if(!required)return amountLabel(ingredient,'it')||null;
 if(!item)return formatMissing(required,required.value);
 const available=parseQuantity(item.quantity);
 if(!available||available.unit!==required.unit)return formatMissing(required,required.value);
 const missing=required.value-available.value;
 return missing>0?formatMissing(required,missing):null;
}

export function pantryIngredientMissingText(pantry:readonly Pick<PantryItem,'name'|'quantity'>[],ingredient:RecipeIngredient,lang:Lang):string|null{
 const missingLabel=pantryIngredientMissingQuantityText(pantry,ingredient);
 if(!missingLabel)return null;
 return lang==='it'?`Mancano ${missingLabel}`:`Missing ${missingLabel}`;
}

export function ingredientHasEnoughQuantity(pantry:readonly (Pick<PantryItem,'name'> & Partial<Pick<PantryItem,'quantity'>>)[],ingredient:RecipeIngredient):boolean{
 const item=pantry.find(entry=>{
  const names=[...ingredient.name,...ingredient.keywords];
  return names.some(name=>containsIngredient(entry.name,name));
 });
 if(!item||!ingredient.amount)return Boolean(item);
 if(!item.quantity)return true;
 const required=parseQuantity(ingredient.amount[0]);
 const available=parseQuantity(item.quantity);
 if(!required||!available||available.unit!==required.unit)return true;
 return available.value>=required.value;
}

export function matchRecipesToPantry(catalog:readonly Recipe[],pantry:readonly (Pick<PantryItem,'name'> & Partial<Pick<PantryItem,'quantity'>>)[],prioritizePantry=true):RecipeMatch[]{
 const matches=catalog.map((recipe,index)=>{
  const matchedIngredients:RecipeIngredient[]=[],missingIngredients:RecipeIngredient[]=[];
  for(const item of recipe.ingredients){
   if(ingredientHasEnoughQuantity(pantry,item))matchedIngredients.push(item);
   else missingIngredients.push(item);
  }
  return {recipe,matchedIngredients,missingIngredients,matchPercent:recipe.ingredients.length?Math.round(matchedIngredients.length/recipe.ingredients.length*100):0,index};
 });
 if(prioritizePantry)matches.sort((a,b)=>b.matchPercent-a.matchPercent||a.missingIngredients.length-b.missingIngredients.length||a.index-b.index);
 return matches.map(({index:_index,...match})=>match);
}
