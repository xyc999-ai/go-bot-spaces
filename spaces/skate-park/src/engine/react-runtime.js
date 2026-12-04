import * as React from 'react';
import * as ReactDOM from 'react-dom';import * as Client from 'react-dom/client';import * as JSX from 'react/jsx-runtime';import * as Scheduler from 'scheduler';
export {createStore as n} from 'zustand/vanilla';export {create as t} from 'zustand';
export const a=()=>Client,c=()=>Scheduler,r=()=>JSX,s=()=>React,o=()=>ReactDOM;
export const i=(factory)=>factory();
export const l=(factory,cache)=>()=>{if(!cache){cache={exports:{}};factory(cache.exports,cache,cache.exports);factory=null}return cache.exports};
export const u=(values,noTag)=>{const target={};for(const key in values)Object.defineProperty(target,key,{get:values[key],enumerable:true});if(!noTag)Object.defineProperty(target,Symbol.toStringTag,{value:'Module'});return target};
export function d(value,nodeMode){if(value?.__esModule&&!nodeMode)return value;const result={};if(value!=null)for(const key of Object.getOwnPropertyNames(value))if(key!=='default')Object.defineProperty(result,key,{get:()=>value[key],enumerable:true});result.default=value;return result;}
