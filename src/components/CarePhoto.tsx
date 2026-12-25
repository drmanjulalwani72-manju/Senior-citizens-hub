import { useState } from 'react';
import { HeartHandshake } from 'lucide-react';
import { CARE_PHOTOS, type CarePhotoKey } from '../data/media';

interface CarePhotoProps {
  photoKey: CarePhotoKey;
  className?: string;
  imgClassName?: string;
}

export function CarePhoto({ photoKey, className = '', imgClassName = '' }: CarePhotoProps) {
  const [failed, setFailed] = useState(false);
  const photo = CARE_PHOTOS[photoKey];

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EDE0F7]/70 text-[#6A1B9A] p-6 text-center ${className}`}
        role="img"
        aria-label={photo.alt}
      >
        <HeartHandshake className="w-10 h-10 mb-2 opacity-80" />
        <p className="font-display font-semibold text-base">{photo.fallbackTitle}</p>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#EDE0F7]/40 ${className}`}>
      <img
        src={photo.src}
        alt={photo.alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
