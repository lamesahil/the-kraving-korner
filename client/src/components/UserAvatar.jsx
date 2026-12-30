import { useState } from 'react';

export default function UserAvatar({ name = '', src = '', sizeClass = 'w-8 h-8' }) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = String(name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={name || 'User avatar'}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} object-cover border border-[#111111] bg-[#EAE3D9] shrink-0`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} inline-flex items-center justify-center border border-[#111111] bg-[#5B7C99] text-[#F8F8F6] font-pixel text-[10px] shrink-0`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
