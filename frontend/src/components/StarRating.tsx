import { useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange?: (score: number) => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Masterpiece'];

export function StarRating({
  value,
  onChange,
  disabled = false,
  size = 'md',
  showLabel = false,
}: StarRatingProps) {
  const [hoverValue, setHoverValue] = useState<number>(0);
  const active = hoverValue || value;

  const sizeClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';

  return (
    <div className="inline-flex items-center gap-2">
      <div
        className="inline-flex items-center gap-1"
        onMouseLeave={() => setHoverValue(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= active;
          return (
            <button
              key={star}
              type="button"
              disabled={disabled || !onChange}
              onMouseEnter={() => onChange && !disabled && setHoverValue(star)}
              onClick={() => onChange && !disabled && onChange(star)}
              className={`rounded p-0.5 transition-transform ${
                onChange && !disabled
                  ? 'cursor-pointer hover:scale-110 active:scale-95'
                  : 'cursor-default'
              }`}
              aria-label={`Rate ${star} out of 5 stars`}
            >
              <Star
                className={`${sizeClass} transition-colors ${
                  filled
                    ? 'fill-[#E50926] text-[#FF3448]'
                    : 'fill-transparent text-[#52525B]'
                }`}
              />
            </button>
          );
        })}
      </div>
      {showLabel && active > 0 && (
        <span className="font-mono text-xs text-[#98989F]">
          {active}/5 · {LABELS[active]}
        </span>
      )}
    </div>
  );
}
