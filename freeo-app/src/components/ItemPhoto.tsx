'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ImageOff } from 'lucide-react';

interface ItemPhotoProps {
  src?: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
}

/** Fills its (relatively positioned) parent, or says plainly that there is no photo. */
export default function ItemPhoto({ src, alt, sizes = '25vw', priority }: ItemPhotoProps) {
  const [brokenSrc, setBrokenSrc] = useState<string>();
  if (!src || src === brokenSrc) {
    return (
      <span className="flex size-full flex-col items-center justify-center gap-1 bg-hero text-sm text-text-muted">
        <ImageOff className="size-6" aria-hidden />
        No photo
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized
      onError={() => setBrokenSrc(src)}
      className="object-cover"
    />
  );
}
