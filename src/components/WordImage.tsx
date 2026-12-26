import { memo, useEffect, useMemo, useState } from 'react';
import type { Word } from '../types';
import { createFallbackWordImage } from '../lib/wordImages';
import { useWordPicture } from '../lib/wordPictures';

interface WordImageProps {
  word: Word;
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

export const WordImage = memo(function WordImage({ word, size = 'medium', className = '' }: WordImageProps) {
  const ownPicture = useWordPicture(word.id);
  const fallback = useMemo(() => {
    const semanticFallback = createFallbackWordImage(word);

    return word.language === 'japanese'
      ? {
          ...semanticFallback,
          src: '/generated-word-images/ja-association-matter.webp',
          illustrationType: 'photo-association',
        }
      : semanticFallback;
  }, [word]);
  const primarySrc = ownPicture || word.imagePath || word.imageUrl || fallback.src;
  const srcWithVersion =
    primarySrc.startsWith('/generated-word-images/')
      ? `${primarySrc}${primarySrc.includes('?') ? '&' : '?'}v=${encodeURIComponent(word.imageSource ?? word.id)}`
      : primarySrc;
  const [src, setSrc] = useState(srcWithVersion);
  const alt = word.imageAlt || fallback.alt;

  useEffect(() => {
    setSrc(srcWithVersion);
  }, [srcWithVersion]);

  return (
    <div className={['word-image-frame', `word-image-${size}`, className].filter(Boolean).join(' ')}>
      <img
        className="word-image"
        src={src}
        alt={alt}
        data-illustration-type={word.illustrationType ?? fallback.illustrationType}
        data-image-source={
          word.imageSource
          ?? (word.language === 'japanese' ? 'generated:openai-imagegen:fallback' : 'generated:semantic-svg-v2')
        }
        loading="lazy"
        decoding="async"
        onError={() => {
          if (src !== fallback.src) {
            setSrc(fallback.src);
          }
        }}
      />
    </div>
  );
});
