'use client';
import{createContext,useCallback,useContext,useEffect,useRef,useState}from'react';
import type{ReactNode}from'react';
import{emptyCart,type Cart}from'@/lib/purchase-types';
import type{Locale}from'@/lib/i18n';
type Intent={variantId:string;quantity:number;version:number;key:string};
type State={cart:Cart;loading:boolean;busy:boolean;error:string|null;refresh:()=>Promise<void>;setQuantity:(variantId:string,quantity:number)=>Promise<boolean>;retry:()=>Promise<boolean>};
const Context=createContext<State|null>(null);
export function CartProvider({locale,children}:{locale:Locale;children:ReactNode}){
 const[cart,setCart]=useState<Cart>(emptyCart),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
 const current=useRef(cart),locked=useRef(false),intent=useRef<Intent|null>(null);
 const accept=useCallback((next:Cart)=>{if(next.version<current.current.version)return;current.current=next;setCart(next);},[]);
 const refresh=useCallback(async()=>{try{const r=await fetch(`/api/purchase/cart?locale=${locale}`,{cache:'no-store',signal:AbortSignal.timeout(10000)}),b=await r.json();if(!r.ok){if(r.status===410){current.current=emptyCart;setCart(emptyCart);}throw Error(b.error?.code||'PURCHASE_UNAVAILABLE');}accept(b.data);setError(null);}catch(e){setError(e instanceof Error?e.message:'PURCHASE_UNAVAILABLE');}finally{setLoading(false);}},[locale,accept]);
 useEffect(()=>{void refresh();const focus=()=>{if(!locked.current)void refresh();};window.addEventListener('focus',focus);return()=>window.removeEventListener('focus',focus);},[refresh]);
 const send=useCallback(async(action:Intent)=>{
  if(locked.current)return false;locked.current=true;setBusy(true);setError(null);
  try{const r=await fetch(`/api/purchase/cart/line?locale=${locale}`,{method:'PUT',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json','Idempotency-Key':action.key},body:JSON.stringify({version:action.version,variantId:action.variantId,quantity:action.quantity})}),b=await r.json();
   if(!r.ok){if(r.status===409||r.status===410){intent.current=null;if(r.status===410){current.current=emptyCart;setCart(emptyCart);}await refresh();}throw Error(b.error?.code||'PURCHASE_UNAVAILABLE');}
   accept(b.data);intent.current=null;return true;
  }catch(e){setError(e instanceof Error?e.message:'PURCHASE_UNAVAILABLE');return false;}finally{locked.current=false;setBusy(false);}
 },[locale,refresh,accept]);
 const setQuantity=useCallback(async(variantId:string,quantity:number)=>{if(intent.current){setError('RETRY_PENDING');return false;}const action={variantId,quantity,version:current.current.version,key:crypto.randomUUID()};intent.current=action;return send(action);},[send]);
 const retry=useCallback(async()=>intent.current?send(intent.current):(await refresh(),false),[send,refresh]);
 return <Context.Provider value={{cart,loading,busy,error,refresh,setQuantity,retry}}>{children}</Context.Provider>;
}
export function useCart(){const state=useContext(Context);if(!state)throw Error('CartProvider is required.');return state;}
