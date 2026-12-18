import {describe,expect,it} from 'vitest';
import {addShoppingItems,mergePantryData,normalizePantryData,pantryItemsEqual,recordPantryAction,removePlannedMeal,sortPantryItems,upsertPlannedMeal,type PantryData} from './pantryData';

const local:PantryData={version:1,expiryReminders:true,expiryRemindersUpdatedAt:0,plannedMeals:[],preferPantryIngredients:true,recipePreferencesUpdatedAt:0,shoppingItems:[],foodEvents:[],items:[
 {id:'same',name:'Local edit',quantity:'2',expiryDate:'2027-01-03'},
 {id:'local',name:'Apples',quantity:'4',expiryDate:'2027-01-02'}
]};
const cloud:PantryData={version:1,expiryReminders:false,expiryRemindersUpdatedAt:0,plannedMeals:[],preferPantryIngredients:true,recipePreferencesUpdatedAt:0,shoppingItems:[],foodEvents:[],items:[
 {id:'same',name:'Cloud copy',quantity:'1',expiryDate:'2027-01-04'},
 {id:'cloud',name:'Milk',quantity:'1 L',expiryDate:'2027-01-01'}
]};

describe('pantry data',()=>{
 it('rejects malformed or unsupported data instead of silently dropping it',()=>{
  expect(()=>normalizePantryData({version:2,items:[],expiryReminders:false})).toThrow('unsupported format');
  expect(()=>normalizePantryData({...local,items:[{id:'bad'}]})).toThrow('invalid food item');
 });

 it('merges both pantries without duplicate IDs and keeps local edits on collisions',()=>{
  const merged=mergePantryData(local,cloud);
  expect(merged.items.map(item=>item.id)).toEqual(['cloud','local','same']);
  expect(merged.items.find(item=>item.id==='same')?.name).toBe('Local edit');
  expect(merged.expiryReminders).toBe(true);
 });

 it('keeps an explicitly newer false reminder preference when merging',()=>{
  const merged=mergePantryData(
   {...local,expiryReminders:false,expiryRemindersUpdatedAt:20},
   {...cloud,expiryReminders:true,expiryRemindersUpdatedAt:10}
  );
  expect(merged.expiryReminders).toBe(false);
  expect(merged.expiryRemindersUpdatedAt).toBe(20);
 });

 it('syncs recipe prioritization with the most recently changed preference',()=>{
  const merged=mergePantryData(
   {...local,preferPantryIngredients:false,recipePreferencesUpdatedAt:50},
   {...cloud,preferPantryIngredients:true,recipePreferencesUpdatedAt:40}
  );
  expect(merged.preferPantryIngredients).toBe(false);
  expect(merged.recipePreferencesUpdatedAt).toBe(50);
 });

 it('accepts legacy data without a preference timestamp and resolves ties locally',()=>{
  const legacy=normalizePantryData({version:1,items:[],expiryReminders:false});
  const merged=mergePantryData(legacy,normalizePantryData({version:1,items:[],expiryReminders:true}));
  expect(legacy.expiryRemindersUpdatedAt).toBe(0);
  expect(merged.expiryReminders).toBe(false);
  expect(legacy.plannedMeals).toEqual([]);
  expect(legacy.preferPantryIngredients).toBe(true);
 });

 it('sorts items with undated foods last',()=>{
  expect(sortPantryItems([
   {id:'none',name:'Bread',quantity:'1',expiryDate:''},
   {id:'later',name:'Apples',quantity:'2',expiryDate:'2027-02-01'},
   {id:'soon',name:'Milk',quantity:'1',expiryDate:'2027-01-01'}
  ]).map(item=>item.id)).toEqual(['soon','later','none']);
 });

 it('recognizes an already synchronized pantry regardless of item order',()=>{
  expect(pantryItemsEqual(local.items,[local.items[1],local.items[0]])).toBe(true);
  expect(pantryItemsEqual(local.items,cloud.items)).toBe(false);
 });

 it('merges meal slots by most recent edit and keeps removals as tombstones',()=>{
  const oldMeal={id:'old',date:'2027-01-03',mealType:'dinner' as const,recipeId:'tomato-pasta',updatedAt:10};
  const newMeal={...oldMeal,id:'new',recipeId:'pea-risotto',updatedAt:20};
  const merged=mergePantryData({...local,plannedMeals:[oldMeal]},{...cloud,plannedMeals:[newMeal]});
  expect(merged.plannedMeals).toEqual([newMeal]);
  const removed=removePlannedMeal({...local,plannedMeals:[newMeal]},'new',30);
  expect(removed.plannedMeals[0].deletedAt).toBe(30);
  expect(mergePantryData(removed,{...cloud,plannedMeals:[newMeal]}).plannedMeals[0].deletedAt).toBe(30);
 });

 it('replaces a planned meal in the same slot and preserves a monotonic update time',()=>{
  const existing={id:'saved',date:'2027-01-03',mealType:'lunch' as const,recipeId:'tomato-pasta',updatedAt:20};
  const updated=upsertPlannedMeal({...local,plannedMeals:[existing]},existing.date,existing.mealType,'pancakes',10);
  expect(updated.plannedMeals).toEqual([{id:'saved',date:'2027-01-03',mealType:'lunch',recipeId:'pancakes',updatedAt:21}]);
 });

 it('keeps an external recipe title and source when a planned meal is normalized',()=>{
  const updated=upsertPlannedMeal(local,'2027-01-03','dinner','themealdb-123',25,{name:'Chicken Handi',emoji:'🍽️',sourceUrl:'https://www.themealdb.com/meal/123'});
  const normalized=normalizePantryData(updated);
  expect(normalized.plannedMeals[0].recipeSnapshot).toEqual({name:'Chicken Handi',emoji:'🍽️',sourceUrl:'https://www.themealdb.com/meal/123'});
  expect(()=>normalizePantryData({...updated,plannedMeals:[{...updated.plannedMeals[0],recipeSnapshot:{name:'bad',emoji:'🍽️',sourceUrl:'javascript:alert(1)'}}]})).toThrow('invalid recipe snapshot');
 });

  it('adds missing recipe ingredients to the shopping list without duplicates',()=>{
   const withItems=addShoppingItems(local,[{name:'Pomodori',quantity:'200 g',recipeId:'carbonara'}],100);
   const duplicate=addShoppingItems(withItems,[{name:'Pomodori',quantity:'200 g',recipeId:'tomato-pasta'}],101);
   expect(duplicate.shoppingItems).toHaveLength(1);
   expect(duplicate.shoppingItems[0].recipeIds).toEqual(['carbonara','tomato-pasta']);
  });

  it('records consumed and wasted pantry items for real impact metrics',()=>{
   const consumed=recordPantryAction(local,local.items[1],'rescued',200);
   expect(consumed.items).toHaveLength(1);
   expect(consumed.foodEvents).toHaveLength(1);
   expect(consumed.foodEvents[0]).toMatchObject({name:'Apples',quantity:'4',kind:'rescued',occurredAt:200});
   const wasted=recordPantryAction(consumed,consumed.items[0],'wasted',300);
   expect(wasted.foodEvents.map(event=>event.kind)).toEqual(expect.arrayContaining(['rescued','wasted']));
  });
});
