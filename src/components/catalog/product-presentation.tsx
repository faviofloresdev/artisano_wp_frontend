'use client';
import {createContext,useContext,useState,type ReactNode} from 'react';
import type {Offer} from '@/lib/purchase-types';
type Selection={selected:string;setSelected:(id:string)=>void;offer:Offer|undefined};
const Context=createContext<Selection|null>(null);
export function ProductPresentation({offers,children}:{offers:Offer[];children:ReactNode}){
 const[selected,setSelected]=useState(()=>offers.find(o=>o.available)?.variantId||offers[0]?.variantId||'');
 const offer=offers.find(o=>o.variantId===selected)||offers.find(o=>o.available)||offers[0];
 return <Context.Provider value={{selected:offer?.variantId||'',setSelected,offer}}>{children}</Context.Provider>;
}
export function useProductPresentation(){return useContext(Context);}
