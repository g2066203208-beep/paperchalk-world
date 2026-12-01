// Run: node --test tests/greenhouse-engine.test.cjs
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"../site/greenhouse/tower-defense-archive.html"),"utf8");
const source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const E=new Function(source.slice(0,source.indexOf("const $=id"))+"return E;")();
const plant=(s,p,k,r,c)=>E.command(s,p,{type:"plant",k,r,c});
test("whole browser script parses",()=>assert.doesNotThrow(()=>new Function(source)));
test("two independent wallets, cooldowns, ownership and collision",()=>{let s=E.create(2);assert(plant(s,0,1,0,0));assert.equal(s.energy[0],125);assert.equal(s.energy[1],225);assert(!plant(s,1,1,0,0));assert(!plant(s,0,1,0,1));assert(plant(s,1,1,1,0));assert(!E.command(s,1,{type:"remove",r:0,c:0}));assert(E.command(s,0,{type:"remove",r:0,c:0}));assert(!plant(s,2,1,0,1));assert(!plant(s,0,99,0,1));});
test("orb cannot be collected twice",()=>{let s=E.create(2);s.orbs=[{id:8,amount:25,x:1,y:1}];assert(E.command(s,0,{type:"orb",id:8}));assert(!E.command(s,1,{type:"orb",id:8}));});
test("automatic wave, first breach consumes mower, second loses",()=>{let s=E.create();for(let i=0;i<601;i++)E.step(s,.05);assert.equal(s.wave,1);s.enemies=[{r:0,x:-.5,k:0,hp:1}];E.step(s,.05);assert(!s.mowers[0]);s.enemies=[{r:0,x:-.5,k:0,hp:1}];E.step(s,.05);assert.equal(s.phase,"lose");});
for(const players of [1,2])test("full six-wave campaign with scripted defense, players="+players,()=>{let s=E.create(players),attempt=0;for(let n=0;n<60000&&!["win","lose"].includes(s.phase);n++){if(n%10===0){for(const o of [...s.orbs])E.command(s,attempt++%players,{type:"orb",id:o.id});for(let p=0;p<players;p++)for(let r=0;r<5;r++)for(const [k,c] of [[0,0],[1,1],[1,2],[0,3],[4,4],[3,5],[2,7],[6,6]])if(!s.units.some(u=>u.c===c&&u.r===r))plant(s,p,k,r,c);}E.step(s,.05);}assert.equal(s.wave,6);assert.equal(s.phase,"win");assert(s.kills>=100);});
