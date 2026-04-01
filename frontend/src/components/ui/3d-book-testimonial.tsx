'use client';

import { useRef, useState } from 'react';
import HTMLFlipBook from 'react-pageflip';
import { useMediaQuery } from '@react-hook/media-query';

interface Testimonial {
  text: string;
  name: string;
  jobtitle: string;
  rating: number;
  initials: string;
}

interface Props {
  testimonials: Testimonial[];
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: rating }, (_, i) => (
        <span key={i} className="material-symbols-outlined text-primary">
          star
        </span>
      ))}
      {Array.from({ length: 5 - rating }, (_, i) => (
        <span key={i} className="material-symbols-outlined text-muted-foreground">
          star
        </span>
      ))}
    </div>
  );
}

function TestimonialCard({ t }: { t: Testimonial }) {
  return (
    <div className="bg-card border flex flex-col items-center justify-center p-6 text-center h-full">
      <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center text-xl font-bold mb-4">
        {t.initials}
      </div>
      <h3 className="font-bold">{t.name}</h3>
      <p className="text-xs text-muted-foreground mb-4">{t.jobtitle}</p>
      <p className="text-sm font-medium mb-4 leading-relaxed">{t.text}</p>
      <StarRating rating={t.rating} />
    </div>
  );
}

// ── Mobile: plain card carousel, no book ────────────────────────────────────
function MobileTestimonials({ testimonials }: Props) {
  const [index, setIndex] = useState(0);
  const t = testimonials[index];

  return (
    <div className="w-full flex flex-col items-center gap-4 py-10 px-4">
      {/* single card */}
      <div className="w-full max-w-75 h-112.5 rounded-lg overflow-hidden shadow-md">
        <TestimonialCard t={t} />
      </div>

      {/* prev / next */}
      <div className="flex items-center gap-6">
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className="px-4 py-2 text-sm rounded-md border border-border disabled:opacity-30 hover:bg-faint transition-colors"
        >
          ← Prev
        </button>

        <span className="text-xs text-muted-foreground tabular-nums">
          {index + 1} / {testimonials.length}
        </span>

        <button
          type="button"
          onClick={() => setIndex((i) => Math.min(testimonials.length - 1, i + 1))}
          disabled={index === testimonials.length - 1}
          className="px-4 py-2 text-sm rounded-md border border-border disabled:opacity-30 hover:bg-faint transition-colors"
        >
          Next →
        </button>
      </div>

      {/* dot indicators */}
      <div className="flex gap-1.5">
        {testimonials.map((_, i) => (
          <button
            key={i}
            title="navigation-button"
            type="button"
            onClick={() => setIndex(i)}
            className={`w-1.5 h-1.5 rounded-full transition-colors ${i === index ? 'bg-primary' : 'bg-border'}`}
          />
        ))}
      </div>
    </div>
  );
}

// ── Desktop: original book, unchanged ───────────────────────────────────────
function DesktopBook({ testimonials }: Props) {
  type HTMLFlipBookRef = {
    pageFlip: () => {
      flip: (pageNum: number) => void;
      flipNext: (forward: boolean) => void;
    };
  } | null;

  const book = useRef<HTMLFlipBookRef>(null);

  const handleFlip = (pageNum: number) => {
    book.current?.pageFlip().flip(pageNum + 1);
  };

  return (
    <div className="w-full flex justify-center items-center py-10">
      <HTMLFlipBook
        ref={book}
        width={300}
        height={450}
        minWidth={200}
        maxWidth={500}
        minHeight={300}
        maxHeight={700}
        startPage={0}
        usePortrait={false}
        size="fixed"
        drawShadow
        flippingTime={900}
        mobileScrollSupport
        clickEventForward
        startZIndex={0}
        autoSize={false}
        maxShadowOpacity={0}
        useMouseEvents={true}
        swipeDistance={30}
        showPageCorners={true}
        disableFlipByClick={false}
        className={''}
        showCover={false}
        style={{}}
      >
        {/* LEFT PAGE → INDEX */}
        <div className="bg-card border p-6 flex flex-col">
          <h2 className="font-bold mb-4 text-sm">Testimonials</h2>
          <ol className="space-y-2 text-xs">
            {testimonials.map((t, i) => (
              <li key={i} className="list-none">
                <button
                  type="button"
                  onClick={() => handleFlip(i)}
                  className="w-full text-left flex justify-between hover:text-primary"
                >
                  <span>{t.name}</span>
                  <span>{i + 1}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        {/* TESTIMONIAL PAGES */}
        {testimonials.map((t, i) => (
          <div
            key={i}
            className="bg-card border flex flex-col items-center justify-center p-6 text-center cursor-grab active:cursor-grabbing"
          >
            <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center text-xl font-bold mb-4">
              {t.initials}
            </div>
            <h3 className="font-bold">{t.name}</h3>
            <p className="text-xs text-muted-foreground mb-4">{t.jobtitle}</p>
            <p className="text-sm font-medium mb-4 leading-relaxed">{t.text}</p>
            <div className="flex gap-1">
              {Array.from({ length: t.rating }, (_, i) => (
                <span key={i} className="material-symbols-outlined text-primary">
                  star
                </span>
              ))}
              {Array.from({ length: 5 - t.rating }, (_, i) => (
                <span key={i} className="material-symbols-outlined text-muted-foreground">
                  star
                </span>
              ))}
            </div>
          </div>
        ))}
      </HTMLFlipBook>
    </div>
  );
}

// ── Root export ──────────────────────────────────────────────────────────────
export function BookTestimonials({ testimonials }: Props) {
  const isDesktop = useMediaQuery('(min-width: 640px)');

  if (!isDesktop) return <MobileTestimonials testimonials={testimonials} />;
  return <DesktopBook testimonials={testimonials} />;
}
