'use client';

import { useEffect, useRef } from 'react';
import { init, use, type EChartsCoreOption } from 'echarts/core';
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import { AriaComponent, GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

use([BarChart, LineChart, PieChart, AriaComponent, GridComponent, LegendComponent, TooltipComponent, SVGRenderer]);

export default function DashboardChart({ option, label }: { option: EChartsCoreOption; label: string }) {
 const host = useRef<HTMLDivElement>(null);
 useEffect(() => {
  if (!host.current) return;
  const chart = init(host.current, undefined, { renderer: 'svg' });
  chart.setOption({ ...option, animation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches, aria: { enabled: true } });
  const observer = new ResizeObserver(() => chart.resize());
  observer.observe(host.current);
  return () => { observer.disconnect(); chart.dispose(); };
 }, [option]);
 return <div ref={host} role="img" aria-label={label} style={{ width: '100%', height: '100%', minWidth: 0 }} data-dashboard-chart/>;
}
