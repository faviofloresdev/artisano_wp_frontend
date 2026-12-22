'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import type { EChartsCoreOption } from 'echarts/core';
import { ModuleIcon, type AdminModule } from './workspace-navigation';
import { RefreshButton } from './refresh-button';
import styles from './workspace-dashboard.module.css';

const Chart = dynamic(() => import('./dashboard-chart'), { ssr: false, loading: () => <div className={styles.chartLoading} aria-hidden="true"/> });
type Data = {
 generatedAt: string;
 period: { days: number; start: string; end: string; timeZone: string };
 finances: null | { incomeMinor: number; expenseMinor: number; balanceMinor: number; daily: { date: string; incomeMinor: number; expenseMinor: number }[] };
 customers: null | { total: number; newCount: number; daily: { date: string; count: number }[] };
 orders: null | { periodCount: number; pendingCount: number; awaitingPaymentCount: number; stages: { state: string; count: number }[]; pending: { id: string; locale: string; source: string; state: string; createdAt: string; totalMinor: number }[] };
};
type Props = { locale: 'es' | 'en'; entries: { id: AdminModule; label: string }[]; onChange: (module: AdminModule) => void; onSessionExpired: () => void };
const palette = ['#d88921', '#3678b8', '#17857d', '#7964bc', '#395b75', '#aa2440', '#97a1af'];

const stageNames: Record<'es' | 'en', Record<string, string>> = { es: { pending: 'Por preparar', preparing: 'En preparación', ready: 'Listos para enviar', shipped: 'Enviados', delivered: 'Entregados', cancelled: 'Cancelados', awaiting_payment: 'Pendientes de pago' }, en: { pending: 'To prepare', preparing: 'Preparing', ready: 'Ready to ship', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', awaiting_payment: 'Awaiting payment' } };

export function WorkspaceDashboard({ locale, entries, onChange, onSessionExpired }: Props) {
 const es = locale === 'es', language = es ? 'es-US' : 'en-US';
 const [days, setDays] = useState('30'), [refresh, setRefresh] = useState(0), [data, setData] = useState<Data | null>(null), [busy, setBusy] = useState(true), [error, setError] = useState('');
 const money = useMemo(() => new Intl.NumberFormat(language, { style: 'currency', currency: 'USD' }), [language]);
 const count = new Intl.NumberFormat(language);
 const labels = stageNames[locale];
 const dateLabel = (date: string) => new Intl.DateTimeFormat(language, { month: 'short', day: 'numeric', timeZone: 'America/New_York' }).format(new Date(date.length === 10 ? date + 'T12:00:00Z' : date));
 useEffect(() => {
  const controller = new AbortController();
  setBusy(true); setError('');
  (async () => {
   try {
    const response = await fetch(`/api/staff/dashboard?locale=${locale}&days=${days}`, { cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) });
    if (response.status === 401) { onSessionExpired(); return; }
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (!result.data?.period?.start || !result.data?.period?.end || !Number.isFinite(Date.parse(result.data.generatedAt))) throw new Error('Invalid dashboard response');
    if (!controller.signal.aborted) setData(result.data);
   } catch {
    if (!controller.signal.aborted) setError(es ? 'No pudimos actualizar el dashboard. Inténtalo de nuevo.' : 'We could not update the dashboard. Please retry.');
   } finally { if (!controller.signal.aborted) setBusy(false); }
  })();
  return () => controller.abort();
 }, [locale, days, refresh, es, onSessionExpired]);

 const chartOptions = useMemo(() => {
  const dates = data?.finances?.daily.map(r => r.date) || [], customers = data?.customers?.daily || [];
  const axis = { axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#748094', fontSize: 11 } };
  const finance: EChartsCoreOption = {
   color: ['#17857d', '#aa2440'], tooltip: { trigger: 'axis', valueFormatter: (value: unknown) => money.format(Number(value) / 100) },
   legend: { top: 0, right: 0, icon: 'circle', itemWidth: 8, textStyle: { color: '#697386' } },
   grid: { left: 8, right: 18, bottom: 8, top: 42, containLabel: true },
   xAxis: { ...axis, type: 'category', boundaryGap: false, data: dates.map(d => new Date(d + 'T12:00:00Z').toLocaleDateString(language, { month: 'short', day: 'numeric', timeZone: 'America/New_York' })) },
   yAxis: { ...axis, type: 'value', minInterval: 100, axisLabel: { color: '#748094', formatter: (v: number) => money.format(v / 100) }, splitLine: { lineStyle: { color: '#edf0f4' } } },
   series: [
    { name: es ? 'Ingresos' : 'Income', type: 'line', smooth: false, symbolSize: 5, showSymbol: dates.length <= 7, areaStyle: { opacity: .07 }, data: data?.finances?.daily.map(r => r.incomeMinor) || [] },
    { name: es ? 'Gastos' : 'Expenses', type: 'line', smooth: false, symbolSize: 5, showSymbol: dates.length <= 7, data: data?.finances?.daily.map(r => r.expenseMinor) || [] },
   ],
  };
  const stages = data?.orders?.stages.filter(r => r.count > 0) || [];
  const orders: EChartsCoreOption = { color: palette, tooltip: { trigger: 'item' }, series: [{ type: 'pie', radius: ['62%', '83%'], center: ['50%', '50%'], label: { show: false }, emphasis: { scale: false }, data: stages.map(r => ({ name: labels[r.state] || r.state, value: r.count, itemStyle: { color: palette[data!.orders!.stages.findIndex(s => s.state === r.state)] } })) }] };
  const customer: EChartsCoreOption = { color: ['#3678b8'], tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, grid: { left: 6, right: 8, top: 20, bottom: 8, containLabel: true }, xAxis: { ...axis, type: 'category', data: customers.map(r => new Date(r.date + 'T12:00:00Z').toLocaleDateString(language, { day: 'numeric', month: 'short', timeZone: 'America/New_York' })) }, yAxis: { ...axis, type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#edf0f4' } } }, series: [{ type: 'bar', barMaxWidth: 22, itemStyle: { borderRadius: [4, 4, 0, 0] }, data: customers.map(r => r.count) }] };
  return { finance, orders, customer };
 }, [data, es, language, money, labels]);

 const noAccess = <p className={styles.empty}>{es ? 'Tu perfil no tiene acceso a estos indicadores.' : 'Your profile does not have access to these metrics.'}</p>;
 const metrics = [
  { key: 'pending', label: es ? 'Pedidos por atender' : 'Orders to fulfill', value: data?.orders ? count.format(data.orders.pendingCount) : '—', note: es ? 'Pagados, por preparar o enviar · Todos los días' : 'Paid, waiting for preparation or shipping · All dates', module: 'sales' as AdminModule, tone: 'amber' },
  { key: 'income', label: es ? 'Ingresos' : 'Income', value: data?.finances ? money.format(data.finances.incomeMinor / 100) : '—', note: es ? 'Cobros y otros ingresos del período' : 'Collected payments and other period income', module: 'finances' as AdminModule, tone: 'teal' },
  { key: 'expense', label: es ? 'Gastos' : 'Expenses', value: data?.finances ? money.format(data.finances.expenseMinor / 100) : '—', note: es ? 'Egresos registrados en el período' : 'Recorded period expenses', module: 'finances' as AdminModule, tone: 'wine' },
  { key: 'customers', label: es ? 'Nuevos clientes' : 'New customers', value: data?.customers ? count.format(data.customers.newCount) : '—', note: data?.customers ? `${count.format(data.customers.total)} ${es ? 'clientes activos en total' : 'active customers in total'}` : es ? 'Sin acceso a clientes' : 'No access to customers', module: 'customers' as AdminModule, tone: 'blue' },
 ];
 return <section className={`workspace-home ${styles.dashboard}`} data-dashboard aria-busy={busy}>
  <div className={styles.toolbar}>
   <div><h2>{es ? 'Tu negocio, de un vistazo' : 'Your business at a glance'}</h2><p>{data ? `${dateLabel(data.period.start)} – ${dateLabel(data.period.end)} · ${es ? 'Hora de Nueva York' : 'New York time'}` : es ? 'Pedidos, finanzas y clientes' : 'Orders, finances and customers'}</p></div>
   <div className={styles.controls}><label htmlFor="dashboard-period">{es ? 'Período' : 'Period'}</label><select id="dashboard-period" value={days} onChange={e => { setData(null); setDays(e.target.value); }}><option value="7">{es ? 'Últimos 7 días' : 'Last 7 days'}</option><option value="30">{es ? 'Últimos 30 días' : 'Last 30 days'}</option><option value="90">{es ? 'Últimos 90 días' : 'Last 90 days'}</option></select><RefreshButton label={es ? 'Actualizar dashboard' : 'Refresh dashboard'} disabled={busy} onClick={() => setRefresh(v => v + 1)}/></div>
  </div>
  {error && <div className={styles.error} role="alert">{error}<button type="button" onClick={() => setRefresh(v => v + 1)}>{es ? 'Reintentar' : 'Retry'}</button></div>}
  {busy && !data && <p role="status" className={styles.loading}>{es ? 'Cargando indicadores…' : 'Loading metrics…'}</p>}
  {data && <>
   <div className={styles.metrics}>{metrics.map(m => <button type="button" key={m.key} data-metric={m.key} className={styles.metric} data-tone={m.tone} disabled={!entries.some(e => e.id === m.module)} onClick={() => onChange(m.module)}><span className={styles.metricHeader}>{m.label}<span className={styles.icon}><ModuleIcon module={m.module}/></span></span><strong>{m.value}</strong><small>{m.note}</small></button>)}</div>
   <div className={styles.grid}>
    <section className={styles.panel} data-dashboard-finances><div className={styles.panelHeading}><h3>{es ? 'Ingresos y gastos' : 'Income and expenses'}</h3>{data.finances && <span>{es ? 'Balance' : 'Balance'}<strong>{money.format(data.finances.balanceMinor / 100)}</strong></span>}</div>
     {data.finances ? <><div className={styles.chart}><Chart option={chartOptions.finance} label={es ? 'Ingresos y gastos diarios en USD' : 'Daily income and expenses in USD'}/></div><p className={styles.caption}>{es ? 'Importes cobrados, incluidos envío e impuestos. El balance es ingresos menos gastos.' : 'Collected amounts include shipping and tax. Balance is income minus expenses.'}</p><details className={styles.table}><summary>{es ? 'Ver datos diarios' : 'View daily data'}</summary><div><table><thead><tr><th>{es ? 'Fecha' : 'Date'}</th><th>{es ? 'Ingresos' : 'Income'}</th><th>{es ? 'Gastos' : 'Expenses'}</th></tr></thead><tbody>{data.finances.daily.map(r => <tr key={r.date}><td>{dateLabel(r.date)}</td><td>{money.format(r.incomeMinor / 100)}</td><td>{money.format(r.expenseMinor / 100)}</td></tr>)}</tbody></table></div></details></> : noAccess}
    </section>
    <section className={styles.panel} data-dashboard-orders><div className={styles.panelHeading}><h3>{es ? 'Estado de los pedidos' : 'Order status'}</h3><span>{es ? 'En el período' : 'In this period'}</span></div>{data.orders ? <><div className={styles.donut}><Chart option={chartOptions.orders} label={es ? 'Distribución de pedidos por estado' : 'Orders by status'}/><div aria-hidden="true"><strong>{count.format(data.orders.periodCount)}</strong><span>{es ? 'pedidos' : 'orders'}</span></div></div>{!data.orders.periodCount && <p className={styles.caption}>{es ? 'No hay pedidos creados en este período.' : 'No orders were created in this period.'}</p>}<ul className={styles.legend}>{data.orders.stages.map((s, i) => <li key={s.state}><span><i style={{ background: palette[i] }}/>{labels[s.state] || s.state}</span><strong>{count.format(s.count)}</strong></li>)}</ul></> : noAccess}</section>
    <section className={styles.panel} data-dashboard-pending><div className={styles.panelHeading}><h3>{es ? 'Primero, estos pedidos' : 'Orders needing attention'}</h3>{data.orders && <span>{es ? 'Más antiguos primero' : 'Oldest first'}</span>}</div>{data.orders ? <>{data.orders.pending.length ? <ul className={styles.queue}>{data.orders.pending.map(order => <li key={order.id}><button type="button" onClick={() => onChange('sales')}><span className={styles.orderIcon}><ModuleIcon module="sales"/></span><span className={styles.orderInfo}><strong>#{order.id.slice(0, 8).toUpperCase()}</strong><small>{order.source === 'web' ? 'Web' : es ? 'Venta manual' : 'Manual sale'} · {dateLabel(order.createdAt)}</small></span><span className={styles.orderStatus}>{labels[order.state] || order.state}</span><strong className={styles.orderAmount}>{money.format(order.totalMinor / 100)}</strong></button></li>)}</ul> : <p className={styles.empty}>{es ? 'Estás al día. No hay pedidos pagados por preparar o enviar.' : 'You are up to date. No paid orders are waiting for preparation or shipping.'}</p>}<div className={styles.queueFooter}><span>{count.format(data.orders.awaitingPaymentCount)} {es ? 'pendientes de pago' : 'awaiting payment'}</span><button type="button" onClick={() => onChange('sales')}>{es ? 'Ver pedidos' : 'View orders'} <span aria-hidden="true">→</span></button></div></> : noAccess}</section>
    <section className={styles.panel} data-dashboard-customers><div className={styles.panelHeading}><h3>{es ? 'Nuevos clientes' : 'New customers'}</h3><span>{es ? 'Registros por día' : 'Daily registrations'}</span></div>{data.customers ? <><div className={styles.customerChart}><Chart option={chartOptions.customer} label={es ? 'Clientes registrados por día' : 'Customers registered per day'}/></div>{!data.customers.newCount && <p className={styles.caption}>{es ? 'No hay nuevos clientes registrados en este período.' : 'No new customers were registered in this period.'}</p>}<details className={styles.table}><summary>{es ? 'Ver datos diarios' : 'View daily data'}</summary><div><table><thead><tr><th>{es ? 'Fecha' : 'Date'}</th><th>{es ? 'Clientes' : 'Customers'}</th></tr></thead><tbody>{data.customers.daily.map(r => <tr key={r.date}><td>{dateLabel(r.date)}</td><td>{count.format(r.count)}</td></tr>)}</tbody></table></div></details></> : noAccess}</section>
   </div>
   <div className={styles.bottom}><p>{es ? 'Actualizado' : 'Updated'} {new Intl.DateTimeFormat(language, { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }).format(new Date(data.generatedAt))} · USD</p><div>{entries.filter(e => ['sales', 'finances', 'customers', 'inventory'].includes(e.id)).map(e => <button type="button" key={e.id} onClick={() => onChange(e.id)}><ModuleIcon module={e.id}/>{e.label}</button>)}</div></div>
  </>}
 </section>;
}
