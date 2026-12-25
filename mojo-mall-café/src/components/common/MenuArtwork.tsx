import React, { useState } from 'react';
import {
  CakeSlice,
  Coffee,
  Croissant,
  CupSoda,
  Flame,
  GlassWater,
  Leaf,
  Pizza,
  Sandwich,
  Sparkles,
  Soup,
  UtensilsCrossed,
} from 'lucide-react';

interface MenuArtworkProps {
  src?: string;
  alt: string;
  categorySlug: string;
  categoryName: string;
  className?: string;
  aspectClass?: string;
  priority?: boolean;
}

const PLATE_TONES: Record<string, string> = {
  coffee: 'from-[#281A12] via-[#1B120C] to-[#120C09]',
  tea: 'from-[#1F2117] via-[#17150F] to-[#100D0A]',
  breakfast: 'from-[#2B1F13] via-[#1C140D] to-[#120D09]',
  lunch: 'from-[#261B12] via-[#1B130E] to-[#110C09]',
  dinner: 'from-[#241612] via-[#18100D] to-[#100B09]',
  pizza: 'from-[#2A1912] via-[#1C120D] to-[#110B09]',
  burger: 'from-[#281811] via-[#1B120D] to-[#110B09]',
  sandwich: 'from-[#261D13] via-[#1B140E] to-[#110C09]',
  pasta: 'from-[#292014] via-[#1B150E] to-[#120D09]',
  'fresh-juice': 'from-[#2B2011] via-[#1D150D] to-[#110C09]',
  smoothies: 'from-[#281A1A] via-[#1B1211] to-[#110B09]',
  'soft-drinks': 'from-[#182022] via-[#141717] to-[#0F0C0A]',
  desserts: 'from-[#281A17] via-[#1B1210] to-[#110B09]',
  'special-offers': 'from-[#2C2112] via-[#1D150C] to-[#120D09]',
};

function CategoryEmblem({ slug }: { slug: string }) {
  const cls = 'w-7 h-7 text-[#C99B4E]/80 stroke-[1.3]';
  switch (slug) {
    case 'coffee':
      return <Coffee className={cls} />;
    case 'tea':
      return <Leaf className={cls} />;
    case 'breakfast':
      return <Croissant className={cls} />;
    case 'pizza':
      return <Pizza className={cls} />;
    case 'burger':
      return <Flame className={cls} />;
    case 'sandwich':
      return <Sandwich className={cls} />;
    case 'pasta':
      return <Soup className={cls} />;
    case 'fresh-juice':
      return <GlassWater className={cls} />;
    case 'smoothies':
    case 'soft-drinks':
      return <CupSoda className={cls} />;
    case 'desserts':
      return <CakeSlice className={cls} />;
    case 'special-offers':
      return <Sparkles className={cls} />;
    default:
      return <UtensilsCrossed className={cls} />;
  }
}

export const MenuArtwork: React.FC<MenuArtworkProps> = ({
  src,
  alt,
  categorySlug,
  categoryName,
  className = '',
  aspectClass = 'aspect-[4/3]',
  priority = false,
}) => {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src && src.trim() && !failed);
  const tone = PLATE_TONES[categorySlug] || 'from-[#251A13] via-[#1A120D] to-[#110C09]';

  return (
    <div className={`relative overflow-hidden bg-[#1A130E] ${aspectClass} ${className}`}>
      {showImage ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div
          className={`w-full h-full bg-gradient-to-br ${tone} flex flex-col items-center justify-center p-5 text-center relative`}
        >
          <div className="w-16 h-16 rounded-full border border-[#C99B4E]/25 flex items-center justify-center mb-3 bg-[#0F0B09]/35">
            <CategoryEmblem slug={categorySlug} />
          </div>
          <span className="font-display text-lg tracking-wide text-[#E5DAC9]/90 leading-snug line-clamp-1">
            {categoryName}
          </span>
          <span className="mt-1 text-[11px] tracking-[0.14em] text-[#C99B4E]/65">
            Mojo Mall Café
          </span>
        </div>
      )}
    </div>
  );
};
