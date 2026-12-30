'use client';

import { BrandLogo } from '@/components/site/brand-logo';
import { useState } from 'react';
export type AdminModule = 'users' | 'catalog-attributes' | 'home' | 'categories' | 'content' | 'instagram' | 'sales' | 'emails' | 'products' | 'variants' | 'attributes' | 'inventory' | 'customers' | 'shipping' | 'shipments' | 'taxes' | 'plans' | 'subscriptions' | 'newsletter' | 'finances' | 'media' | 'stores' | 'retailers';
type Entry = { id: AdminModule; label: string; description: string; group: string };
export function workspaceEntries(locale: 'es' | 'en', capabilities: { action: string; locales: string[] }[]): Entry[] {
 const es = locale === 'es', has = (action: string) => capabilities.some(c => c.action === action && c.locales.includes(locale));
 return [
  { id: 'home' as const, label: es ? 'Inicio' : 'Overview', description: '', group: es ? 'Mi espacio' : 'Workspace' },
  ...(has('users.manage') ? [{id:'users' as const,label:es?'Usuarios y accesos':'Users and access',description:es?'Invita al personal, asigna roles y administra sus accesos.':'Invite staff, assign roles and manage access.',group:es?'Configuraci\u00f3n':'Configuration'}] : []),
  ...(has('order.read') ? [{ id: 'sales' as const, label: es ? 'Pedidos y ventas' : 'Orders and sales', description: es ? 'Consulta las compras y acompaña cada pedido hasta su entrega.' : 'Review purchases and follow each order through delivery.', group: es ? 'Operación' : 'Operations' }] : []),
  ...([
   ['catalog-attributes','Atributos de productos','Product attributes','Cat\u00e1logo','Catalog'],['products','Productos','Products','Catálogo','Catalog'],['variants','Presentaciones y precios','Variants and prices','Catálogo','Catalog'],['categories','Categorías','Categories','Catálogo','Catalog'],['attributes','Características y filtros','Features and filters','Catálogo','Catalog'],['inventory','Inventario','Inventory','Catálogo','Catalog'],['customers','Clientes','Customers','Operación','Operations'],['shipping','Configuración de envíos','Shipping settings','Configuración','Configuration'],['taxes','Impuestos','Taxes','Configuración','Configuration'],['plans','Planes recurrentes','Recurring plans','Configuración','Configuration'],['subscriptions','Suscripciones','Subscriptions','Suscripciones','Subscriptions'],['newsletter','Newsletter','Newsletter','Comunicación','Communication'],['finances','Ingresos y gastos','Income and expenses','Finanzas','Finance'],['retailers','Tiendas y cadenas','Retailers','Puntos de venta','Retail locations'],['media','Imágenes','Images','Comunicación','Communication'],
  ] as const).filter(([id])=>has(id+'.read')||id==='categories'&&capabilities.some(c=>c.action==='category.read'&&c.locales.length)).map(([id,esLabel,enLabel,esGroup,enGroup])=>({id,label:es?esLabel:enLabel,description:es?`Gestiona ${esLabel.toLowerCase()} desde tu panel.`:`Manage ${enLabel.toLowerCase()} from your workspace.`,group:es?esGroup:enGroup})),
  ...(has('order.read')?[{id:'shipments' as const,label:es?'Seguimiento de envíos':'Shipment tracking',description:es?'Prepara, despacha y confirma la entrega de los pedidos.':'Prepare, dispatch and confirm delivery of orders.',group:es?'Operación':'Operations'}]:[]),
  ...(has('content.read') ? [
   { id: 'content' as const, label: es ? 'Contenido de la web' : 'Website content', description: es ? 'Actualiza los textos, las imágenes y las secciones de tu web.' : 'Update your website copy, images and sections.', group: es ? 'Comunicación' : 'Communication' },
   { id: 'instagram' as const, label:'Instagram', description:es?'Edita y ordena las publicaciones del inicio.':'Edit and arrange the home posts.',group:es?'Comunicación':'Communication' },
   { id: 'emails' as const, label: es ? 'Correos' : 'Emails', description: es ? 'Administra las plantillas de correo de cada proceso.' : 'Manage email templates for each process.', group: es ? 'Comunicación' : 'Communication' },
   { id: 'stores' as const, label: es ? 'Locales donde comprar' : 'Retail locations', description: es ? 'Edita los locales, sus cadenas y productos disponibles.' : 'Edit locations, retailers and their product assortment.', group: es ? 'Puntos de venta' : 'Retail locations' },
  ] : []),
 ].sort((a,b)=>{
  const groups=es?['Mi espacio','Catálogo','Configuración','Puntos de venta','Operación','Suscripciones','Finanzas','Comunicación']:['Workspace','Catalog','Configuration','Retail locations','Operations','Subscriptions','Finance','Communication'];
  const order:AdminModule[]=['home','categories','catalog-attributes','attributes','products','variants','inventory','shipping','taxes','plans','users','retailers','stores','customers','sales','shipments','subscriptions','finances','media','content','instagram','emails','newsletter'];
  return groups.indexOf(a.group)-groups.indexOf(b.group)||order.indexOf(a.id)-order.indexOf(b.id);
 });
}
export function ModuleIcon({ module }: { module: AdminModule }) {
 const paths: Partial<Record<AdminModule, string>> = {
  users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M17 4a4 4 0 0 1 0 7M22 21v-2a4 4 0 0 0-3-3.9',
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  sales: 'M6 7h12l2 14H4L6 7ZM9 8V6a3 3 0 0 1 6 0v2',
  categories: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  content: 'M5 3h10l4 4v14H5ZM14 3v5h5M8 12h8M8 16h6',
  instagram:'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM17 7h.01',
  emails: 'M3 5h18v14H3ZM3 6l9 7 9-7',
  products:'M12 3 3 7.5V17l9 4 9-4V7.5L12 3ZM3 7.5l9 4 9-4M12 11.5V21M7.5 5.2l9 4.3',
  variants:'M3 5h8l10 10-6 6L3 9V5ZM7 8h.01',
  inventory:'M3 9h18v12H3ZM2 4h20v5H2ZM9 13h6',
  customers:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M17 4a4 4 0 0 1 0 7M22 21v-2a4 4 0 0 0-3-3.9',
  shipping:'M1 4h13v13H1ZM14 8h4l4 4v5h-8M8 19a2 2 0 1 0-4 0 2 2 0 0 0 4 0M20 19a2 2 0 1 0-4 0 2 2 0 0 0 4 0',
  shipments:'M4 12l5 5L20 6M3 3h18v18H3Z',
  taxes:'M5 3h14v18l-3-2-4 2-4-2-3 2V3ZM8 8h8M8 12h5',
  finances:'M12 3v18M17 6H9a3 3 0 0 0 0 6h6a3 3 0 0 1 0 6H6',
  plans:'M20 7a9 9 0 0 0-15-2L3 7M3 2v5h5M4 17a9 9 0 0 0 15 2l2-2M16 17h5v5',
  subscriptions:'M12 8v4l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  newsletter:'M3 5h18v14H3ZM3 6l9 7 9-7',
  media:'M3 3h18v18H3ZM3 17l6-6 5 5 3-3 4 4M16 7h.01',
  retailers:'M3 10h18l-2-7H5L3 10ZM5 10v11h14V10M9 21v-7h6v7',
  stores:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  'catalog-attributes':'M4 4h16v16H4ZM8 9h8M8 15h5',
  attributes:'M4 7h16M4 17h16M8 4v6M16 14v6',
 };
 return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[module]||paths.categories}/></svg>;
}
export function WorkspaceNavigation({ entries, current, onChange, locale }: { entries: Entry[]; current: AdminModule; onChange: (module: AdminModule) => void; locale: 'es' | 'en' }) {
 const [expanded,setExpanded]=useState(false);
 return <aside className="workspace-sidebar">
  <a href={locale === 'es' ? '/es' : '/en'} className="workspace-brand"><BrandLogo className="admin-logo" priority/><span>ARTISANO<small>{locale === 'es' ? 'Administración' : 'Administration'}</small></span></a>
  <button className="workspace-menu-toggle" type="button" aria-expanded={expanded} aria-controls="workspace-navigation" onClick={()=>setExpanded(!expanded)}><span>{entries.find(entry=>entry.id===current)?.label}</span><span>{locale==='es'?'Módulos':'Modules'} <span aria-hidden="true">{expanded?'−':'+'}</span></span></button>
  <nav id="workspace-navigation" data-expanded={expanded} aria-label={locale === 'es' ? 'Módulos de administración' : 'Administration modules'}>
   {entries.map((entry, index) => <div key={entry.id}>
    {entries[index - 1]?.group !== entry.group && <p className="workspace-nav-group">{entry.group}</p>}
    <button type="button" onClick={() => {onChange(entry.id);setExpanded(false);}} aria-current={current === entry.id ? 'page' : undefined}><ModuleIcon module={entry.id}/><span>{entry.label}</span></button>
   </div>)}
  </nav>
  <div className="workspace-sidebar-note"><span className="workspace-security-dot"/>{locale === 'es' ? 'Acceso protegido con multifactor' : 'Protected with multi-factor authentication'}</div>
 </aside>;
}
export function WorkspaceHome({ entries, name, locale, onChange }: { entries: Entry[]; name: string; locale: 'es' | 'en'; onChange: (module: AdminModule) => void }) {
 const es = locale === 'es';
 const preferred=entries.filter(e=>['sales','products','inventory','customers','content','media'].includes(e.id));
 const quick=preferred.length>=4?preferred:entries.filter(e=>e.id!=='home').slice(0,6);
 return <section className="workspace-home">
  <div className="workspace-welcome"><div><p className="workspace-eyebrow">{es ? 'Tu espacio de trabajo' : 'Your workspace'}</p><h2>{es ? 'Hola' : 'Hello'}, {name.split(' ')[0]}.</h2><p>{es ? 'Todo listo para continuar. Elige qué quieres gestionar hoy.' : 'Ready when you are. Choose what you want to manage today.'}</p></div><span className="workspace-welcome-mark" aria-hidden="true">A.</span></div>
  <div className="workspace-section-heading"><h2>{es ? 'Accesos rápidos' : 'Quick access'}</h2><p>{es ? 'Herramientas disponibles para tu perfil.' : 'Tools available to your profile.'}</p></div>
  <div className="workspace-module-grid">{quick.map(entry => <button type="button" className="workspace-module-card" key={entry.id} onClick={() => onChange(entry.id)}><span className={`workspace-module-icon workspace-module-icon--${entry.id}`}><ModuleIcon module={entry.id}/></span><strong>{entry.label}</strong><span>{entry.description}</span><span className="workspace-module-open">{es ? 'Abrir módulo' : 'Open module'}<span aria-hidden="true">→</span></span></button>)}</div>
 </section>;
}
