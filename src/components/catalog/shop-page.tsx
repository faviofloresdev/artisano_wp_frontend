import {AttributeFilters,type Selection} from './attribute-filters';
import Link from 'next/link';
import Form from 'next/form';
import { notFound } from 'next/navigation';
import { Button, buttonVariants } from '@/components/ui/button';
import { ShopHero } from './shop-hero';
import { ProductCard } from './product-card';
import { products, categories,CatalogQueryInvalid,CatalogUnavailable } from '@/lib/catalog';
import {ServiceState} from '@/components/site/service-state';
import { messages, type Locale } from '@/lib/i18n';
import { copy } from '@/lib/site-copy';
import { href } from '@/lib/routes';
import { previewProductImage, previewProductDetails, previewProductSecondaryImage } from '@/lib/local-preview';
import styles from './shop.module.css';

export type Search = Record<string, string | string[] | undefined>;
export async function ShopPage({ locale, search }: { locale: Locale; search: Search }) {
  const t = copy[locale]; const c = messages[locale];
  const q = typeof search.q === 'string' ? search.q.trim().normalize('NFC') : '';
  if ((search.q !== undefined && typeof search.q !== 'string') || q.length > 80 || /[\u0000-\u001f\u007f]/.test(q)) notFound();
  const rawPage = search.page ?? '1';
  if (typeof rawPage !== 'string' || !/^[1-9][0-9]*$/.test(rawPage) || Number(rawPage) > 10000) notFound();
  let facets:Selection[]=[];
  if(search.facets!==undefined){try{
   if(typeof search.facets!=='string'||search.facets.length>6000)notFound();
   facets=JSON.parse(search.facets);
   if(!Array.isArray(facets)||facets.length>8||facets.some(f=>!f||typeof f.attributeId!=='string'||!f.attributeId.match(/^[a-f0-9-]{36}$/)))notFound();
  }catch{notFound();}}

  if(search.attributeFilters!==undefined){
   if(search.attributeFilters!=='1')notFound();const map=new Map<string,any>();
   for(const [key,raw]of Object.entries(search)){const parts=key.split('.');if(!['attr','bool','min','max'].includes(parts[0]))continue;
    const id=parts[1];if(parts.length!==2||!id.match(/^[a-f0-9-]{36}$/))notFound();
    if(parts[0]==='attr'){const codes=Array.isArray(raw)?raw:raw?[raw]:[];if(codes.length)map.set(id,codes);}
    else if(parts[0]==='bool'){if(raw==='true'||raw==='false')map.set(id,raw==='true');else if(raw!=='')notFound();}
    else{if(Array.isArray(raw)||raw!==undefined&&raw!==''&&!Number.isFinite(Number(raw)))notFound();if(raw!==undefined&&raw!==''){const range=map.get(id)||{};range[parts[0]]=Number(raw);map.set(id,range);}}
   }facets=[...map].map(([attributeId,value])=>({attributeId,value}));if(facets.length>8)notFound();
  }
  const category = search.category;
  if (category !== undefined && (typeof category !== 'string' || category.length > 160 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(category))) notFound();
  const page = Number(rawPage);
  const features=(Array.isArray(search.features)?search.features:search.features===undefined?[]:[search.features]).flatMap(value=>value.split(','));
  if(features.length>8||new Set(features).size!==features.length||features.some(code=>!/^[a-z][a-z0-9-]{0,79}$/.test(code)))notFound();
  const loaded = await Promise.all([products(locale, page, q, category,features,facets,true), categories(locale)]).catch(error=>{if(error instanceof CatalogQueryInvalid)notFound();if(error instanceof CatalogUnavailable)return null;throw error;});
  if(!loaded)return <ServiceState locale={locale}/>;
  const [result,groups]=loaded;
  const choices=result.meta.features||[];
  const link = (n: number, selected: string | undefined,attributes=features) => `${href(locale, 'shop')}?${new URLSearchParams({ ...(q ? { q } : {}), ...(selected ? { category: selected } : {}),...(attributes.length?{features:attributes.join(',')} :{}),...(facets.length?{facets:JSON.stringify(facets)}:{}), page: String(n) })}`;
  return <>
    <ShopHero locale={locale}/>
    <section id="catalog" className={`site-container section-pad ${styles.catalog}`} aria-label={c.catalog}>
      <div className={styles.toolbar}>
      <div className={styles.intro}><span>{locale==='es'?'ELIGE TU FAVORITO':'FIND YOUR FAVORITE'}</span><h2>{c.catalog}</h2></div>
      <Form scroll={false} action={href(locale, 'shop')} className={`search-form ${styles.search}`} role="search">
        <div><label htmlFor="q">{c.search}</label><input id="q" name="q" type="search" defaultValue={q} maxLength={80} placeholder={c.searchHint} /></div>
        {facets.length>0&&<input type="hidden" name="facets" value={JSON.stringify(facets)}/>}
        {category && <input type="hidden" name="category" value={category} />}
        {features.map(code=><input key={code} type="hidden" name="features" value={code}/>)}
        <Button type="submit">{c.submit}</Button>
        {(q || category || features.length>0 || facets.length>0) && <Link scroll={false} href={href(locale, 'shop')} className={buttonVariants({ variant: 'outline' })}>{t.clearFilters}</Link>}
      </Form>
      </div>
      <div className={styles.filters}>
      {groups.length > 0 && <nav className={`category-pills ${styles.categories}`} aria-label={t.category}>
        <Link href={link(1, undefined)} scroll={false} aria-current={!category ? 'page' : undefined}>{t.all}</Link>
        {groups.map(group => <Link key={group.id} href={link(1, group.slug)} scroll={false} aria-current={category === group.slug ? 'page' : undefined}>{group.name}</Link>)}
      </nav>}
      <p className={styles.count} role="status">{result.meta.pagination.total} {result.meta.pagination.total===1?(locale==='es'?'producto':'product'):c.products}{q&&<> · “{q}”</>}</p>
      </div>
      {features.length>0&&<div className={styles.selected} aria-label={locale==='es'?'Filtros activos':'Active filters'}>{features.map(code=><Link key={code} scroll={false} href={link(1,category,features.filter(f=>f!==code))} aria-label={`${locale==='es'?'Quitar':'Remove'} ${choices.find(f=>f.code===code)?.label||code}`}>{choices.find(f=>f.code===code)?.label||code}<span aria-hidden="true">×</span></Link>)}</div>}
      <div className={styles.catalogBody}>
      <aside className={styles.attributes} aria-label={locale==='es'?'Filtros por atributos':'Attribute filters'}>
        <details open><summary>{locale==='es'?'Características':'Features'}<span aria-hidden="true">⌄</span></summary>
        <Form key={`${category}:${q}:${features.join(',')}`} scroll={false} action={href(locale,'shop')}>
          {facets.length>0&&<input type="hidden" name="facets" value={JSON.stringify(facets)}/>}
          {q&&<input type="hidden" name="q" value={q}/>}{category&&<input type="hidden" name="category" value={category}/>}
          <fieldset><legend className="sr-only">{locale==='es'?'Selecciona las características':'Select product features'}</legend>
          <p className={styles.hint}>{locale==='es'?'Encuentra productos con todas las características que elijas.':'Find products with every feature you select.'}</p>
          {[...choices,...features.filter(code=>!choices.some(f=>f.code===code)).map(code=>({code,label:code,count:0}))].map(feature=><label key={feature.code} className={styles.option}><input type="checkbox" name="features" value={feature.code} defaultChecked={features.includes(feature.code)} disabled={feature.count===0&&!features.includes(feature.code)}/><span>{feature.label}</span><small>{feature.count}</small></label>)}
          {!choices.length&&!features.length&&<p className={styles.hint}>{locale==='es'?'No hay características disponibles para esta búsqueda.':'No features available for this search.'}</p>}
          </fieldset>
          <Button type="submit" disabled={!choices.length&&!features.length}>{locale==='es'?'Aplicar filtros':'Apply filters'}</Button>
          {features.length>0&&<Link href={link(1,category,[])} scroll={false} className={styles.resetAttributes}>{locale==='es'?'Quitar características':'Clear features'}</Link>}
        </Form></details>
        <AttributeFilters key={JSON.stringify(facets)} choices={result.meta.attributes||[]} selected={facets} action={href(locale,'shop')} q={q} category={category} features={features} locale={locale}/>
      </aside>
      <div className={styles.results}>
      {result.data.length === 0 ? <div className={`empty-state ${styles.empty}`}><span className="empty-mark" aria-hidden="true">○</span><h3>{q || category || features.length || facets.length ? c.noResults : c.noAvailable}</h3><p>{locale==='es'?'Prueba con otro nombre, ajusta los filtros o explora todas nuestras presentaciones.':'Try a different name, adjust the filters, or explore all our products again.'}</p>{(q||category||features.length>0||facets.length>0)&&<Link scroll={false} href={href(locale,'shop')} className={buttonVariants()}>{t.clearFilters}</Link>}</div> :
        <div className={`product-grid ${styles.grid}`}>{result.data.map(item => <ProductCard key={item.id} item={item} locale={locale} previewImage={previewProductImage(item.id)} secondaryImage={previewProductSecondaryImage(item.id)} details={previewProductDetails(item.id, locale)} />)}</div>}
      {result.meta.pagination.pageCount > 1 && <nav aria-label={c.page} className="pagination">
        {page > 1 && <Link scroll={false} href={link(page - 1, category)} className={buttonVariants({ variant: 'outline' })}>{c.previous}</Link>}
        <span>{c.page} {page} {c.of} {result.meta.pagination.pageCount}</span>
        {page < result.meta.pagination.pageCount && <Link scroll={false} href={link(page + 1, category)} className={buttonVariants({ variant: 'outline' })}>{c.next}</Link>}
      </nav>}
      </div></div>
    </section>
  </>;
}
