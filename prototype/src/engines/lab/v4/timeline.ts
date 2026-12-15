// Evidence replay: exact archived keys only; no interpolated original values.
export type Rect=readonly [number,number,number,number];
export interface ObservedKey {scrollY:number;scrollHeight:number;rect:Rect;bitmap:readonly [number,number];context:string|null}
export function atObservedKey(keys:readonly ObservedKey[],scrollY:number):ObservedKey|null {
 return keys.find(k=>k.scrollY===scrollY)??null;
}
// Independent interpolation fixture, not original camera or stateAt.
export function interpolateRect(a:Rect,b:Rect,t:number):Rect {
 if(!Number.isFinite(t)||t<0||t>1)throw Error('outside interval');
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t];
}
