import React, { useState } from 'react';
import { BedDouble } from 'lucide-react';
import { RoomType } from '../../types/hotel';
import { ROOM_TYPE_IMAGES } from '../../services/hotelLogic';

interface RoomImageProps {
  src?: string;
  roomType: RoomType;
  alt: string;
  className?: string;
}

export const RoomImage: React.FC<RoomImageProps> = ({ src, roomType, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = !failed ? src || ROOM_TYPE_IMAGES[roomType] : ROOM_TYPE_IMAGES[roomType];

  if (failed && resolvedSrc === src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500 ${className}`}
      >
        <BedDouble className="w-8 h-8 mb-1.5 text-slate-400" />
        <span className="text-xs font-medium">{roomType}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover bg-slate-100 ${className}`}
    />
  );
};
