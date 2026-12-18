import {describe,expect,it} from 'vitest';
import {ingredientHasEnoughQuantity,matchRecipesToPantry,pantryIngredientMissingText,recipes} from './recipeMatching';

describe('recipe matching',()=>{
 it('ranks recipes by pantry ingredient coverage and finds Italian/English names',()=>{
  const matches=matchRecipesToPantry(recipes,[
   {name:'Uova fresche'},
   {name:'Zucchine'},
   {name:'Latte intero'},
   {name:'Pasta integrale'},
   {name:'Pomodori'}
  ]);
  expect(matches[0].recipe.id).toBe('zucchini-frittata');
  expect(matches[0].matchedIngredients.map(item=>item.name[0])).toEqual(['Uova','Zucchine','Latte']);
  expect(matches[0].matchPercent).toBe(100);
  expect(matches.find(match=>match.recipe.id==='tomato-pasta')?.matchedIngredients).toHaveLength(2);
 });

 it('matches accent-insensitively and identifies missing ingredients',()=>{
  const [match]=matchRecipesToPantry(recipes,[{name:'Zucchinì'}]);
  expect(match.recipe.id).toBe('zucchini-frittata');
  expect(match.matchedIngredients).toHaveLength(1);
  expect(match.missingIngredients.map(item=>item.name[0])).toEqual(['Uova','Latte']);
  expect(match.matchPercent).toBe(33);
 });

 it('preserves catalog order when pantry prioritization is switched off',()=>{
  const matches=matchRecipesToPantry(recipes,[{name:'Riso'},{name:'Piselli'}],false);
  expect(matches.map(match=>match.recipe.id)).toEqual(recipes.map(recipe=>recipe.id));
 });

 it('includes pasta alla carbonara and matches its core ingredients',()=>{
  const match=matchRecipesToPantry(recipes,[{name:'Pasta'},{name:'Uova'},{name:'Guanciale'},{name:'Pecorino romano'}])
   .find(result=>result.recipe.id==='carbonara');
  expect(match?.recipe.name[0]).toBe('Pasta alla carbonara');
  expect(match?.matchPercent).toBe(100);
 });

 it('includes a broad Italian local catalog',()=>{
  const ids=recipes.map(recipe=>recipe.id);
  expect(ids).toEqual(expect.arrayContaining([
   'cacio-e-pepe','amatriciana','bolognese-pasta','lasagna','margherita-pizza','diavola-pizza','puttanesca-pasta','arrabbiata-pasta','shrimp-pasta','minestrone','tuna-pasta','fresh-salad'
  ]));
 });

 it('attributes curated recipes to their official recipe sources',()=>{
  const carbonara=recipes.find(recipe=>recipe.id==='carbonara');
  const norma=recipes.find(recipe=>recipe.id==='norma-pasta');
  expect(carbonara?.sourceLabel).toBe('GialloZafferano');
  expect(carbonara?.sourceUrl).toContain('giallozafferano.it');
  expect(norma?.sourceLabel).toBe('Fatto in casa da Benedetta');
  expect(norma?.sourceUrl).toContain('fattoincasadabenedetta.it');
 });

 it('calculates missing recipe quantities in compatible units',()=>{
  const carbonara=recipes.find(recipe=>recipe.id==='carbonara')!;
  const eggs=carbonara.ingredients.find(ingredient=>ingredient.name[0]=='Uova')!;
  expect(ingredientHasEnoughQuantity([{name:'Uova',quantity:'1'}],eggs)).toBe(false);
  expect(pantryIngredientMissingText([{name:'Uova',quantity:'1'}],eggs,'it')).toBe('Mancano 1');
  expect(pantryIngredientMissingText([{name:'Pasta',quantity:'500 g'}],carbonara.ingredients[0],'it')).toBeNull();
 });
});
