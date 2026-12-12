import { useEffect, useState } from 'react';
import { getAudio } from '../lib/db';

export function SongCover({ image, ...props }: { image: string; alt: string; className?: string }) {
  const [source, setSource] = useState<{ key: string; url: string }>();
  useEffect(() => {
    if (!image.startsWith('cover:')) return;
    let active = true, url = '';
    getAudio(image).then(blob => {
      if (active && blob) {
        url = URL.createObjectURL(blob);
        setSource({ key: image, url });
      }
    }).catch(() => {});
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [image]);
  const src = image.startsWith('cover:') ? (source?.key === image ? source.url : '') : image;
  return src ? <img src={src} {...props} /> : null;
}
