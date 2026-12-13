// IRONLINE data: classes, raiders, yards, upgrades. One job: numbers.
export const HEROES = [
  { key:'ram',  name:'BRUNO', cls:'RAMMER',  hp:26, move:3, range:1, dmg:5, push:2, color:'#12b5a5', dark:'#0a6e64', blurb:'Shoves 2 tiles. Built for the rails.' },
  { key:'rifle',name:'WREN',  cls:'RIFLEMAN',hp:18, move:3, range:4, dmg:6, push:0, color:'#2e9be6', dark:'#17679c', blurb:'Range 4. Cover cuts her hit chance.' },
  { key:'hook', name:'ODILE', cls:'HOOKER',  hp:20, move:4, range:3, dmg:3, push:-2,color:'#7c5cff', dark:'#4c34b8', blurb:'Pulls 2 tiles. Drag them onto the line.' },
  { key:'bomb', name:'PIP',   cls:'BOMBER',  hp:19, move:3, range:2, dmg:4, push:1, color:'#f5a623', dark:'#a96e0d', blurb:'Splash + shove. Barrels love Pip.' },
];
export const RAIDERS = {
  brute:{ cls:'BRUTE',  hp:10, move:2, range:1, dmg:3, color:'#e63e7b', dark:'#93224d' },
  gunner:{cls:'GUNNER', hp:7,  move:3, range:3, dmg:3, color:'#c93ee6', dark:'#7c2494' },
  sapper:{cls:'SAPPER', hp:7,  move:4, range:1, dmg:2, color:'#ff6b35', dark:'#a63d17' },
};
export const RAIDER_NAMES = ['VEX','MORO','JUNO','SKAR','TIBO','RHEA','KOLT','NIX','ORLO','FENN','ZADA','BRIX'];
// track = row the train crosses. terrain: C crate(cover) B barrel(explodes) S switch(delays train)
export const YARDS = [
  { name:'DEPOT YARD', track:3, raiders:['brute','gunner','sapper','brute','gunner','sapper','gunner','brute'],
    terrain:{ '2,1':'C','5,1':'C','3,5':'B','6,5':'C','1,6':'S','5,6':'B' } },
  { name:'COAL YARD', track:4, raiders:['brute','gunner','sapper','gunner','brute','sapper','gunner','brute','sapper','gunner'],
    terrain:{ '1,1':'B','4,1':'C','6,2':'C','2,6':'C','5,6':'B','7,6':'S','3,2':'C' } },
  { name:'TERMINUS', track:3, raiders:['brute','gunner','sapper','brute','gunner','sapper','brute','gunner','sapper','brute','gunner','sapper'],
    terrain:{ '2,0':'C','5,0':'B','1,5':'C','4,6':'B','6,6':'C','7,1':'S','3,5':'C','6,2':'B' } },
];
export const UPGRADES = [
  { key:'push', name:'+1 SHOVE',   text:'Every push and pull goes 1 tile farther.' },
  { key:'hp',   name:'+4 PLATING', text:'All heroes heal 4 and gain +4 max HP.' },
  { key:'dmg',  name:'+1 DAMAGE',  text:'Every hero hits 1 harder, forever.' },
  { key:'move', name:'+1 BOOTS',   text:'All heroes move 1 tile farther.' },
  { key:'gold', name:'+80 GOLD',   text:'Take the money. Rank loves money.' },
  { key:'grip', name:'IRON GRIP',  text:'Heroes can never be pushed by raiders.' },
];
export const RANKS = ['S','A','B','C'];
