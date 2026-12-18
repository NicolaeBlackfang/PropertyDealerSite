"use client";

import { useCallback, useEffect, useState } from "react";
import type { PropertyImage } from "@shared/types";

type GalleryImage = Pick<PropertyImage, "url" | "thumbUrl" | "alt">;

export function PropertyGallery({ images, title, contain = false }: { images: GalleryImage[]; title: string; contain?: boolean }) {
  const photos = images.filter((image) => Boolean(image?.url));
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  const safeIndex = photos.length ? Math.min(index, photos.length - 1) : 0;
  const current = photos[safeIndex];

  const go = useCallback(
    (delta: number) => {
      if (photos.length < 2) return;
      setIndex((value) => (value + delta + photos.length) % photos.length);
    },
    [photos.length],
  );

  useEffect(() => {
    if (!lightbox) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setLightbox(false);
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, lightbox]);

  if (!photos.length) {
    return (
      <div className="grid aspect-[16/10] w-full place-items-center rounded-2xl border border-slate-200 bg-slate-100 text-sm text-slate-500">
        No photos yet
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className={`relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 shadow-sm ${contain ? "bg-white" : "bg-slate-900"}`}>
        <img
          key={current.url}
          src={current.url}
          alt={current.alt || title}
          className={`h-full w-full ${contain ? "object-contain" : "object-cover"}`}
          draggable={false}
        />

        {photos.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-slate-950/55 text-white backdrop-blur transition hover:bg-slate-950/80 focus:outline-none focus:ring-2 focus:ring-white/70"
              aria-label="Previous photo"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m15 6-6 6 6 6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-slate-950/55 text-white backdrop-blur transition hover:bg-slate-950/80 focus:outline-none focus:ring-2 focus:ring-white/70"
              aria-label="Next photo"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m9 6 6 6-6 6" />
              </svg>
            </button>
          </>
        ) : null}

        <button
          type="button"
          onClick={() => setLightbox(true)}
          className="absolute bottom-3 right-3 rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-slate-950/85"
        >
          View full size
        </button>
        <span className="absolute bottom-3 left-3 rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur">
          {safeIndex + 1} / {photos.length}
        </span>
      </div>

      {photos.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Property photos">
          {photos.map((photo, photoIndex) => (
            <button
              key={`${photo.url}-${photoIndex}`}
              type="button"
              role="tab"
              aria-selected={photoIndex === safeIndex}
              aria-label={`Photo ${photoIndex + 1}`}
              onClick={() => setIndex(photoIndex)}
              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-[72px] sm:w-28 ${
                photoIndex === safeIndex
                  ? "border-brand ring-2 ring-brand/20"
                  : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <img src={photo.thumbUrl || photo.url} alt="" loading="lazy" className={`h-full w-full ${contain ? "bg-white object-contain" : "object-cover"}`} />
            </button>
          ))}
        </div>
      ) : null}

      {lightbox ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} photo ${safeIndex + 1}`}
          onClick={() => setLightbox(false)}
        >
          <div className="relative max-h-full w-full max-w-6xl" onClick={(event) => event.stopPropagation()}>
            <img
              src={current.url}
              alt={current.alt || title}
              className="mx-auto max-h-[85vh] w-auto max-w-full rounded-lg object-contain shadow-2xl"
            />
            <button
              type="button"
              onClick={() => setLightbox(false)}
              className="absolute right-2 top-2 z-10 rounded-lg bg-slate-950/70 px-3 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-slate-950/90"
            >
              Close
            </button>
            {photos.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
                  aria-label="Previous photo"
                >
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m15 6-6 6 6 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
                  aria-label="Next photo"
                >
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m9 6 6 6-6 6" />
                  </svg>
                </button>
              </>
            ) : null}
            <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg bg-slate-950/60 px-3 py-1.5 text-xs font-semibold text-white">
              {safeIndex + 1} / {photos.length}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
