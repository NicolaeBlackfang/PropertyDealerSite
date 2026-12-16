import type { Lang, Property } from "@shared/types";
import { isVideoFile, videoEmbedUrl } from "@shared/format";
import { t } from "@shared/i18n";
import { PropertyGallery } from "./PropertyGallery";
import { normalizeImages } from "@shared/format";

export function PropertyMediaSection({ property, lang = "en" }: { property: Property; lang?: Lang }) {
  const videos = Array.isArray(property.videos) ? property.videos : [];
  const plans = normalizeImages(property.floorPlans as any, `${property.title} floor plan`);
  const hasVideo = Boolean(property.videoUrl) || videos.length > 0;

  return (
    <>
      {hasVideo ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <h2 className="text-xl font-semibold text-slate-900">{t(lang, "detail.videoTour")}</h2>
          <div className="mt-4 space-y-4">
            {property.videoUrl ? (
              isVideoFile(property.videoUrl) ? (
                <video controls preload="metadata" className="w-full rounded-xl bg-slate-950" src={property.videoUrl} />
              ) : (
                <iframe
                  src={videoEmbedUrl(property.videoUrl)}
                  title={`${property.title} video`}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="aspect-video w-full rounded-xl border-0 bg-slate-950"
                />
              )
            ) : null}
            {videos.map((video) => (
              <div key={video.id || video.url}>
                <video controls preload="metadata" className="w-full rounded-xl bg-slate-950" src={video.url} />
                {video.label ? <p className="mt-1 text-xs text-slate-500">{video.label}</p> : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {plans.length ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <h2 className="text-xl font-semibold text-slate-900">{t(lang, "detail.floorPlans")}</h2>
          <div className="mt-4">
            <PropertyGallery images={plans} title={`${property.title} floor plan`} contain />
          </div>
        </div>
      ) : null}
    </>
  );
}
