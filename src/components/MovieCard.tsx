import React from 'react';
import Link from 'next/link';
import { Movie } from '@/types';
import { PosterCover } from './PosterCover';

interface MovieCardProps {
  movie: Movie;
  href?: string;
  onClick?: () => void;
  className?: string;
}

export function MovieCard({
  movie,
  href = `/bank/${movie.id}`,
  onClick,
  className = '',
}: MovieCardProps) {
  const content = (
    <article className="group flex flex-col h-full text-left transition-all">
      <div className="relative overflow-hidden rounded-xl">
        <PosterCover
          title={movie.title}
          identifier={movie.tmdbId || movie.id}
          done={movie.done}
          year={movie.year}
          posterUrl={movie.posterUrl}
          className="transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </div>

      <div className="pt-2.5 pb-1 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-sans font-semibold text-sm sm:text-[15px] leading-snug text-text group-hover:text-primary-bright transition-colors line-clamp-1">
            {movie.title}
          </h3>
          {movie.originalTitle && movie.originalTitle !== movie.title && (
            <p className="text-[11px] text-lavender/80 italic truncate leading-tight mt-0.5">
              {movie.originalTitle}
            </p>
          )}

          <div className="text-muted text-xs mt-1 flex items-center gap-1.5 flex-wrap">
            {movie.year && <span className="font-pixel text-[11px] text-muted">{movie.year}</span>}
            {movie.runtime && (
              <>
                <span className="text-muted/40">·</span>
                <span>{movie.runtime}m</span>
              </>
            )}
            {movie.moods && movie.moods.length > 0 && (
              <>
                <span className="text-muted/40">·</span>
                <span className="text-lavender/90">#{movie.moods[0]}</span>
                {movie.moods.length > 1 && (
                  <span className="text-muted/60 text-[10px]">+{movie.moods.length - 1}</span>
                )}
              </>
            )}
          </div>
        </div>

        {movie.log && (
          <div className="mt-2 pt-1.5 border-t border-line/40 flex items-center justify-between text-[10px] sm:text-[11px] text-muted gap-1 min-w-0 whitespace-nowrap">
            <span className="truncate flex items-center gap-1 whitespace-nowrap">
              <span className="hidden min-[380px]:inline text-muted/70">Rating</span>
              <span className="text-text font-bold">★ {movie.log.rating}</span>
              <span className="text-muted/50 hidden min-[380px]:inline text-[10px]">/10</span>
            </span>
            <span className="text-neon-magenta font-semibold truncate text-right flex items-center gap-1 justify-end whitespace-nowrap">
              <span className="hidden min-[380px]:inline text-neon-magenta/70 font-normal">Potensi</span>
              <span className="font-bold">⚡ {movie.log.contentPotential}</span>
              <span className="text-neon-magenta/50 hidden min-[380px]:inline text-[10px]">/10</span>
            </span>
          </div>
        )}
      </div>
    </article>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`block w-full text-left focus-visible:outline-2 focus-visible:outline-primary rounded-xl transition-opacity ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <Link
      href={href}
      className={`block w-full text-left focus-visible:outline-2 focus-visible:outline-primary rounded-xl transition-opacity ${className}`}
    >
      {content}
    </Link>
  );
}
