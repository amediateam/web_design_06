// Independent PRNG fixture; original draws(seed) is HOLD.
import {faceSeed} from '../../accepted/face-seed.ts';
export function createFixtureDraws(text:string):()=>number {
 let state=faceSeed(text)||1n;
 return ()=>{state=BigInt.asUintN(64,state^(state<<13n));state=BigInt.asUintN(64,state^(state>>7n));state=BigInt.asUintN(64,state^(state<<17n));return Number(state>>11n)/9007199254740992;};
}
export function fixturePalette(seed:string,colors:readonly string[]):string{
 if(!colors.length)throw Error('empty palette');
 return colors[Math.floor(createFixtureDraws(seed)()*colors.length)];
}
