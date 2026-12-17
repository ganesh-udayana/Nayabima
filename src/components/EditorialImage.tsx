import { useState } from 'react';

interface EditorialImageProps {
  src: string;
  alt: string;
  aspectClass?: string;
  className?: string;
  eyebrow?: string;
  caption?: string;
}

export function EditorialImage({
  src,
  alt,
  aspectClass = 'aspect-[16/9]',
  className = '',
  eyebrow,
  caption,
}: EditorialImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  return (
    <figure
      className={`relative overflow-hidden rounded-md border border-border bg-surface-container ${aspectClass} ${className}`}
    >
      {!hasError ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setHasError(true)}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-surface-container text-on-surface-variant gap-2"
          role="img"
          aria-label={alt}
        >
          <span className="material-symbols-outlined text-[32px] text-primary" aria-hidden="true">
            balance
          </span>
          <span className="font-mono text-mono-sm text-primary uppercase">NyayaBima Editorial Visual</span>
          <p className="font-body text-body-sm max-w-sm">{alt}</p>
        </div>
      )}

      {(eyebrow || caption) && (
        <figcaption className="absolute inset-x-0 bottom-0 p-4 sm:p-5 bg-gradient-to-t from-black/85 via-black/45 to-transparent text-white flex flex-col gap-1 pointer-events-none">
          {eyebrow && (
            <span className="font-mono text-mono-sm tracking-wider uppercase text-secondary-container">
              {eyebrow}
            </span>
          )}
          {caption && (
            <p className="font-title text-title-sm sm:text-title-md text-white text-pretty">
              {caption}
            </p>
          )}
        </figcaption>
      )}
    </figure>
  );
}
