import {createField} from './field.ts';
import {geometry,blinkAt,paintFace,seed32} from './face.ts';
import {startFrameLoop} from './lifecycle.ts';
import {springStep,mixCamera,project,sampleTrack} from './motion.ts';
const host=document.querySelector<HTMLElement>('#field')!,cpuHost=document.querySelector<HTMLElement>('#cpu')!;
const field=createField(host),cpu=createField(cpuHost,true);
Object.assign(window,{hoyLab:{field,cpu,geometry,blinkAt,seed32,paintFace,startFrameLoop,springStep,mixCamera,project,sampleTrack,createField}});
