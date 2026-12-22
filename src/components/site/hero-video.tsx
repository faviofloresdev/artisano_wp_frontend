'use client';

import Image from 'next/image';
import {useEffect, useRef, useState} from 'react';

export function HeroVideo({active, paused, src, poster, alt}: {
  active: boolean; paused: boolean; src: string; poster: string; alt: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (video.current) observer.observe(video.current);
    return () => observer.disconnect();
  }, []);

  const playing = active && !paused && visible && !failed;
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (!playing) { element.pause(); return; }
    let current = true;
    element.muted = true;
    void element.play().catch(() => { if (current) setFailed(true); });
    return () => { current = false; element.pause(); };
  }, [playing]);

  return <>
    <Image src={poster} alt={alt} fill sizes="100vw" priority/>
    <video ref={video} className="hero-background-video" src={!failed ? src : undefined}
      poster={poster} muted loop playsInline autoPlay={playing} preload="none" disablePictureInPicture
      aria-hidden="true" tabIndex={-1} hidden={failed} onError={() => setFailed(true)}/>
  </>;
}
