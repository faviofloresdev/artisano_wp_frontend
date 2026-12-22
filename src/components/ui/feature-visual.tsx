'use client';
import { useState } from 'react';
import { FeatureIcon } from './feature-icon';

export function FeatureVisual({icon,imageUrl,size=40}:{icon:string;imageUrl?:string;size?:number}){
 const[failed,setFailed]=useState('');
 return imageUrl&&/^\/images\/library\/[a-f0-9]{64}\.webp$/.test(imageUrl)&&failed!==imageUrl?
  <img src={imageUrl} alt="" width={size} height={size} style={{width:size,height:size,objectFit:'contain',flexShrink:0}} onError={()=>setFailed(imageUrl)}/>:
  <FeatureIcon icon={icon} size={size}/>;
}
