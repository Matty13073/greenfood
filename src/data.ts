export type Lang = 'it' | 'en';
export type Pair = readonly [string,string];
export const tr = (p: Pair, l: Lang) => p[l === 'it' ? 0 : 1];
export const foods = [
 {name:['Latte fresco','Fresh milk'] as Pair, emoji:'🥛',qty:'1 L',days:1,category:'fridge',macro:[46,4.9,3.3,1.6]},
 {name:['Zucchine','Zucchini'] as Pair,emoji:'🥒',qty:'500 g',days:2,category:'fresh',macro:[17,3.1,1.2,0.3]},
 {name:['Uova','Eggs'] as Pair,emoji:'🥚',qty:'6',days:4,category:'fridge',macro:[143,0.7,12.6,9.5]},
 {name:['Pomodori','Tomatoes'] as Pair,emoji:'🍅',qty:'400 g',days:5,category:'fresh',macro:[18,3.9,0.9,0.2]},
 {name:['Pasta','Pasta'] as Pair,emoji:'🍝',qty:'500 g',days:180,category:'pantry',macro:[359,71,13,2]},
 {name:['Piselli surgelati','Frozen peas'] as Pair,emoji:'🫛',qty:'300 g',days:90,category:'freezer',macro:[81,14,5,0.4]}
];
