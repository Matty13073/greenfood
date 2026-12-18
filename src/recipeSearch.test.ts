import {describe,expect,it} from 'vitest';
import {matchRecipesToPantry} from './recipeMatching';
import {getRecipeSearchTerms,localizeMealName,parseMealDatabaseResults} from './recipeSearch';

describe('online recipe search results',()=>{
 it('parses search results and matches their ingredients against the local pantry',()=>{
  const found=parseMealDatabaseResults({meals:[{
   idMeal:'52795',
   strMeal:'Chicken Handi',
   strSource:'https://www.themealdb.com/meal/52795',
   strIngredient1:'Chicken',
   strIngredient2:'Tomatoes',
   strIngredient3:'Garlic',
   strIngredient4:''
  }]});
  const [match]=matchRecipesToPantry(found,[{name:'pollo fresco'},{name:'Pomodori'}]);
  expect(found[0].id).toBe('themealdb-52795');
  expect(match.matchedIngredients.map(item=>item.name[0])).toEqual(['Chicken','Tomatoes']);
  expect(match.missingIngredients.map(item=>item.name[0])).toEqual(['Aglio']);
 });

 it('handles empty results and uses a safe source URL for untrusted source data',()=>{
  expect(parseMealDatabaseResults({meals:null})).toEqual([]);
  const [recipe]=parseMealDatabaseResults({meals:[{
   idMeal:'88',strMeal:'Sample recipe',strSource:'javascript:alert(1)',strIngredient1:'Rice'
  }]});
  expect(recipe.sourceUrl).toBe('https://www.themealdb.com/meal/88');
  expect(()=>parseMealDatabaseResults({meals:'not a list'})).toThrow('invalid response');
 });

  it('translates common Italian shrimp searches for TheMealDB',()=>{
   expect(getRecipeSearchTerms('gamberetti')).toEqual(['gamberetti','shrimp','prawn']);
  });

  it('localizes Spanish external recipe names for the Italian app',()=>{
   expect(localizeMealName('Gambas al ajillo')).toEqual(['Gamberetti all’aglio','Garlic shrimp']);
   expect(localizeMealName('Arroz con gambas y calamar')).toEqual(['Riso con gamberetti e calamari','Rice with shrimp and calamari']);
   expect(localizeMealName('Jamaican Pepper Shrimp')[0]).toBe('Gamberetti piccanti alla giamaicana');
  });
});
