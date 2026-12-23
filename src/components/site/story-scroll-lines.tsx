'use client';

import { useEffect, useRef } from 'react';
import styles from './story-scroll-lines.module.css';

type Point = readonly [number, number];

// Broad rounded lobes and an inset rim, following the supplied empanada reference.
function foldedContour(points: readonly Point[], folds: number) {
  const at = (t: number): Point => {
    const u = 1 - t;
    const coordinate = (axis: 0 | 1) => u ** 3 * points[0][axis] + 3 * u ** 2 * t * points[1][axis] + 3 * u * t ** 2 * points[2][axis] + t ** 3 * points[3][axis];
    return [coordinate(0), coordinate(1)];
  };
  const start = at(0);
  let d = `M ${start[0]} ${start[1]}`;
  for (let i = 0; i < folds; i++) {
    const a = at(i / folds), b = at((i + 1) / folds), m = at((i + .5) / folds);
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy) || 1;
    d += ` Q ${(m[0] + dy / length * 32).toFixed(2)} ${(m[1] - dx / length * 32).toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)}`;
  }
  let rim = '';
  for (let i = 0; i <= 64; i++) {
    const t = i / 64, p = at(t), a = at(Math.max(0, t - .001)), b = at(Math.min(1, t + .001));
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy) || 1;
    rim += `${i ? ' L' : 'M'} ${(p[0] - dy / length * 14).toFixed(2)} ${(p[1] + dx / length * 14).toFixed(2)}`;
  }
  return { edge: d, rim };
}

const leftContour = foldedContour([[285, -12], [250, 166], [132, 217], [-12, 246]], 8);
const rightContour = foldedContour([[20, 372], [22, 144], [132, 58], [312, 58]], 10);

export function StoryScrollLines() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = root.current;
    const section = node?.parentElement;
    if (!node || !section) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const update = () => {
      frame = 0;
      const bounds = section.getBoundingClientRect();
      // Finish when the complete section is comfortably inside the viewport.
      // For taller mobile sections, finish as their upper edge reaches the top.
      const finishTop = Math.max(0, (window.innerHeight - bounds.height) / 2);
      const progress = motion.matches ? 1 : Math.max(0, Math.min(1, (window.innerHeight - bounds.top) / (window.innerHeight - finishTop)));
      node.style.setProperty('--line-progress', String(progress));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    const resize = new ResizeObserver(schedule);
    resize.observe(section);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      motion.removeEventListener('change', schedule);
      resize.disconnect();
    };
  }, []);

  return <div ref={root} className={styles.lines} aria-hidden="true" data-story-lines>
    <svg className={styles.left} viewBox="0 0 300 300" preserveAspectRatio="none" focusable="false"><path pathLength="1" d={leftContour.edge} /><path className={styles.rim} pathLength="1" d={leftContour.rim} /></svg>
    <svg className={styles.right} viewBox="0 0 300 360" preserveAspectRatio="none" focusable="false"><path pathLength="1" d={rightContour.edge} /><path className={styles.rim} pathLength="1" d={rightContour.rim} /></svg>
  </div>;
}
