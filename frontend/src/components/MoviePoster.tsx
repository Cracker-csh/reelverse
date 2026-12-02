import { useState } from 'react';
import { resolvePosterUrl } from '../services/api';

interface MoviePosterProps {
  title: string;
  releaseYear: number;
  posterPath: string;
  posterUrl?: string | null;
  className?: string;
}

function PosterImage({
  src,
  title,
  releaseYear,
  className,
}: {
  src: string;
  title: string;
  releaseYear: number;
  className: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#101013]">
        <img
          src="/poster-fallback.svg"
          alt={`${title} (${releaseYear}) poster fallback`}
          className={`h-full w-full object-cover object-center ${className}`}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080808] via-[#080808]/85 to-transparent p-3 text-center">
          <p className="line-clamp-2 font-display text-xs font-bold tracking-wide text-[#F5F5F5] uppercase">
            {title}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-[#E50926]">
            {releaseYear}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#101013]">
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-b from-[#17171B] to-[#101013]"
        />
      )}
      <img
        src={src}
        alt={`${title} (${releaseYear}) official movie poster`}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover object-center transition-all duration-500 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
      />
    </div>
  );
}

export function MoviePoster({
  title,
  releaseYear,
  posterPath,
  posterUrl,
  className = '',
}: MoviePosterProps) {
  const src = resolvePosterUrl(posterPath, posterUrl);

  return (
    <PosterImage
      key={src || `${title}-${releaseYear}`}
      src={src}
      title={title}
      releaseYear={releaseYear}
      className={className}
    />
  );
}
