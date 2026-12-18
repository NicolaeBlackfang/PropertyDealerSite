"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { saveListingAction } from "@/app/admin/actions";
import type { Property, PropertyDetail, PropertyImage, PropertyMedia } from "@shared/types";

const QUICK_DETAILS = [
  "Floor",
  "Total floors",
  "Facing",
  "Parking",
  "Lift",
  "Furnishing",
  "Handover",
  "Service charge",
  "Road width",
  "Approval",
  "Documents",
  "Balcony",
];

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-slate-500">{description}</p> : null}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function ListingForm({ property, csrf }: { property?: Property; csrf: string }) {
  const p = property;
  const existing = useMemo<PropertyImage[]>(() => {
    const list = Array.isArray(p?.images) ? p.images : [];
    return list
      .map((image, index) => {
        if (!image) return null;
        if (typeof image === "string") {
          return { id: `existing-${index}`, url: image, thumbUrl: image, alt: p?.title || "" };
        }
        return {
          ...image,
          id: image.id || `existing-${index}`,
          url: image.url,
          thumbUrl: image.thumbUrl || image.url,
          alt: image.alt || p?.title || "",
        };
      })
      .filter(Boolean) as PropertyImage[];
  }, [p]);
  const existingVideos = useMemo<PropertyMedia[]>(() => {
    const list: any[] = Array.isArray(p?.videos) ? (p.videos as any[]) : [];
    return list
      .map((video, index) => {
        if (!video) return null;
        const raw = typeof video === "string" ? { url: video } : video;
        return { ...raw, id: raw.id || `existing-video-${index}`, url: raw.url, label: raw.label || `Video ${index + 1}` };
      })
      .filter(Boolean) as PropertyMedia[];
  }, [p]);
  const existingPlans = useMemo<PropertyImage[]>(() => {
    const list: any[] = Array.isArray(p?.floorPlans) ? (p.floorPlans as any[]) : [];
    return list
      .map((plan, index) => {
        if (!plan) return null;
        if (typeof plan === "string") return { id: `existing-plan-${index}`, url: plan, thumbUrl: plan, alt: `${p?.title || ""} floor plan` };
        return { ...plan, id: plan.id || `existing-plan-${index}`, url: plan.url, thumbUrl: plan.thumbUrl || plan.url };
      })
      .filter(Boolean) as PropertyImage[];
  }, [p]);

  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [removedVideos, setRemovedVideos] = useState<Set<string>>(new Set());
  const [removedPlans, setRemovedPlans] = useState<Set<string>>(new Set());
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [featured, setFeatured] = useState(Boolean(p?.featured));
  const [details, setDetails] = useState<PropertyDetail[]>(p?.details?.length ? p.details : []);
  const [description, setDescription] = useState(p?.description || "");

  const previews = useMemo(
    () => newFiles.map((file) => ({ file, name: file.name, url: URL.createObjectURL(file) })),
    [newFiles],
  );

  useEffect(() => {
    return () => previews.forEach((item) => URL.revokeObjectURL(item.url));
  }, [previews]);

  useEffect(() => {
    const input = fileInputRef.current;
    if (!input || typeof DataTransfer === "undefined") return;
    const transfer = new DataTransfer();
    for (const file of newFiles) transfer.items.add(file);
    input.files = transfer.files;
  }, [newFiles]);

  function addFiles(list: FileList | null) {
    const incoming = Array.from(list || []).filter((file) => /^image\//.test(file.type));
    if (!incoming.length) return;
    setNewFiles((files) => [...files, ...incoming].slice(0, 20));
  }

  function toggleRemove(id: string) {
    setRemoved((ids) => {
      const next = new Set(ids);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleRemoveVideo(id: string) {
    setRemovedVideos((ids) => {
      const next = new Set(ids);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleRemovePlan(id: string) {
    setRemovedPlans((ids) => {
      const next = new Set(ids);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function addDetail(label = "") {
    setDetails((rows) => [...rows, { label, value: "" }]);
  }

  function updateDetail(index: number, key: "label" | "value", value: string) {
    setDetails((rows) => rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  }

  function removeDetail(index: number) {
    setDetails((rows) => rows.filter((_, i) => i !== index));
  }

  function addQuick(label: string) {
    if (details.some((d) => d.label.trim().toLowerCase() === label.toLowerCase())) return;
    addDetail(label);
  }

  return (
    <form action={saveListingAction} className="space-y-5">
      <input type="hidden" name="csrf" value={csrf} />
      {p ? <input type="hidden" name="id" value={String(p.id)} /> : null}

      <Card title="Basics" description="The headline information visitors see first.">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="label" htmlFor="title">Title</label>
            <input id="title" name="title" className="field" defaultValue={p?.title || ""} placeholder="e.g. Modern 3-bedroom flat in Gulshan" required />
          </div>
          <div>
            <label className="label" htmlFor="type">Property type</label>
            <select id="type" name="type" className="field" defaultValue={p?.type || "apartment"}>
              <option value="apartment">Apartment</option>
              <option value="house">House</option>
              <option value="plot">Plot</option>
              <option value="commercial">Commercial</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="purpose">Purpose</label>
            <select id="purpose" name="purpose" className="field" defaultValue={p?.purpose || "sale"}>
              <option value="sale">For sale</option>
              <option value="rent">For rent</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="price">Price (BDT)</label>
            <input id="price" name="price" type="number" min="0" className="field" defaultValue={p?.price ?? ""} placeholder="0" required />
          </div>
          <div>
            <label className="label" htmlFor="status">Status</label>
            <select id="status" name="status" className="field" defaultValue={p?.status || "available"}>
              <option value="available">Available</option>
              <option value="sold">Sold</option>
              <option value="rented">Rented</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="label" htmlFor="location">Location</label>
            <input id="location" name="location" className="field" defaultValue={p?.location || ""} placeholder="Area, city" required />
          </div>
        </div>
      </Card>

      <Card title="Size & layout" description="Use the unit that matches the property: sq ft for flats, katha or shotang for land.">
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <label className="label" htmlFor="areaSqft">Area</label>
            <input id="areaSqft" name="areaSqft" type="number" min="0" className="field" defaultValue={p?.areaSqft ?? ""} placeholder="1200" />
          </div>
          <div>
            <label className="label" htmlFor="areaUnit">Unit</label>
            <select id="areaUnit" name="areaUnit" className="field" defaultValue={p?.areaUnit || "sqft"}>
              <option value="sqft">sq ft</option>
              <option value="katha">katha</option>
              <option value="shotang">shotang</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="bedrooms">Bedrooms</label>
            <input id="bedrooms" name="bedrooms" type="number" min="0" className="field" defaultValue={p?.bedrooms ?? ""} placeholder="3" />
          </div>
          <div>
            <label className="label" htmlFor="bathrooms">Bathrooms</label>
            <input id="bathrooms" name="bathrooms" type="number" min="0" className="field" defaultValue={p?.bathrooms ?? ""} placeholder="2" />
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-3">
            <label className="label !mb-0" htmlFor="description">Full description</label>
            <span className={`text-xs font-medium ${description.length > 9500 ? "text-amber-600" : "text-slate-400"}`}>
              {description.length.toLocaleString()} / 10,000
            </span>
          </div>
          <textarea
            id="description"
            name="description"
            rows={9}
            maxLength={10000}
            className="field resize-y"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={"Describe the property the way you would explain it to a buyer:\n\n• Building and unit condition\n• Nearby schools, markets, hospitals, and transport\n• Parking, lift, gas, water, and electricity\n• Service charge, handover date, and documents\n• Why this property is a good deal"}
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Write freely — line breaks are preserved on the website. Mention the details a Bangladeshi buyer usually asks about: floor, facing, road width, utilities, parking, and documents.
          </p>
        </div>
      </Card>

      <Card title="Property details" description="Add any extra specifications. These appear as a clean grid on the public listing.">
        {details.length ? (
          <div className="space-y-3">
            {details.map((row, index) => (
              <div key={index} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
                <input
                  name="detail_label"
                  className="field !min-h-[42px] !py-2 text-sm"
                  value={row.label}
                  onChange={(e) => updateDetail(index, "label", e.target.value)}
                  placeholder="Label (e.g. Facing)"
                  aria-label={`Detail ${index + 1} label`}
                />
                <input
                  name="detail_value"
                  className="field !min-h-[42px] !py-2 text-sm"
                  value={row.value}
                  onChange={(e) => updateDetail(index, "value", e.target.value)}
                  placeholder="Value (e.g. South)"
                  aria-label={`Detail ${index + 1} value`}
                />
                <button
                  type="button"
                  onClick={() => removeDetail(index)}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  aria-label={`Remove detail ${index + 1}`}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
            No extra details yet. Add rows below, or start with a quick-add label.
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {QUICK_DETAILS.map((label) => {
            const used = details.some((d) => d.label.trim().toLowerCase() === label.toLowerCase());
            return (
              <button
                key={label}
                type="button"
                onClick={() => addQuick(label)}
                disabled={used}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  used ? "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300" : "border-slate-300 text-slate-600 hover:border-brand hover:bg-brand/5 hover:text-brand-dark"
                }`}
              >
                + {label}
              </button>
            );
          })}
        </div>
        <button type="button" onClick={() => addDetail()} className="btn-outline mt-3 !min-h-[40px] !py-2 text-sm">
          + Add custom detail
        </button>

        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
          <input
            type="checkbox"
            name="featured"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand"
          />
          <span>
            <span className="block text-sm font-medium text-slate-800">Featured listing</span>
            <span className="block text-xs text-slate-500">Featured properties are highlighted on the home page.</span>
          </span>
        </label>
      </Card>

      <Card title="Map" description="Optional embedded map for the property location.">
        <label className="label" htmlFor="mapEmbedUrl">Google Maps URL</label>
        <input id="mapEmbedUrl" name="mapEmbedUrl" className="field" defaultValue={p?.mapEmbedUrl || ""} placeholder="Paste a Google Maps share link or embed code" />
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          Paste the normal share link from Google Maps (for example a <code className="rounded bg-slate-100 px-1">google.com/maps/place/…</code> link) or the full embed code. It is converted to an embeddable map automatically.
        </p>
      </Card>

      <Card title="Video tour" description="Add a YouTube/Vimeo link, a direct video URL, or upload a short local video.">
        <div>
          <label className="label" htmlFor="videoUrl">Video URL (optional)</label>
          <input id="videoUrl" name="videoUrl" className="field" defaultValue={p?.videoUrl || ""} placeholder="https://www.youtube.com/watch?v=… or /uploads/tour.mp4" />
          <p className="mt-1 text-xs text-slate-500">Direct files should be MP4, WebM, or MOV. Local uploads are limited to 50MB each.</p>
        </div>

        {existingVideos.length ? (
          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Current videos</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {existingVideos.map((video) => {
                const isRemoved = removedVideos.has(video.id || "");
                return (
                  <div key={video.id || video.url} className={`flex items-center gap-3 rounded-xl border p-2.5 ${isRemoved ? "border-red-200 bg-red-50/50 opacity-60" : "border-slate-200 bg-slate-50/60"}`}>
                    <span className="grid h-10 w-14 shrink-0 place-items-center rounded-lg bg-slate-900 text-white">
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7-11-7Z" /></svg>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-800">{video.label || "Video"}</span>
                      <a href={video.url} target="_blank" rel="noopener" className="block truncate text-xs text-brand">Open file</a>
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleRemoveVideo(video.id || "")}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${isRemoved ? "bg-white text-slate-700 ring-1 ring-slate-200" : "bg-red-600 text-white hover:bg-red-700"}`}
                    >
                      {isRemoved ? "Undo" : "Remove"}
                    </button>
                    {isRemoved ? <input type="hidden" name="removeVideo" value={video.id || video.url} /> : null}
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-brand/50 hover:bg-brand/5">
          <span className="text-sm font-medium text-slate-700">Add video files</span>
          <span className="mt-0.5 text-xs text-slate-500">MP4, WebM, or MOV · up to 50MB each · max 6 videos</span>
          <input
            id="newVideos"
            name="newVideos"
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
            multiple
            className="sr-only"
          />
        </label>
      </Card>

      <Card title="Floor plans" description="Upload floor-plan images. They appear in a separate gallery on the public listing.">
        {existingPlans.length ? (
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Current floor plans</p>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {existingPlans.map((plan) => {
                const isRemoved = removedPlans.has(plan.id || "");
                return (
                  <div key={plan.id || plan.url} className={`relative overflow-hidden rounded-xl border ${isRemoved ? "border-red-200 opacity-60" : "border-slate-200"}`}>
                    <img src={plan.url} alt={plan.alt || "Floor plan"} className="h-24 w-full bg-white object-contain sm:h-28" />
                    <button
                      type="button"
                      onClick={() => toggleRemovePlan(plan.id || "")}
                      className={`absolute inset-x-2 bottom-2 rounded-lg px-2 py-1.5 text-xs font-semibold shadow-sm ${isRemoved ? "bg-white text-slate-700" : "bg-red-600 text-white hover:bg-red-700"}`}
                    >
                      {isRemoved ? "Undo remove" : "Remove"}
                    </button>
                    {isRemoved ? <input type="hidden" name="removeFloorPlan" value={plan.id || plan.url} /> : null}
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-brand/50 hover:bg-brand/5">
          <span className="text-sm font-medium text-slate-700">Add floor plans</span>
          <span className="mt-0.5 text-xs text-slate-500">JPG, PNG, WebP, GIF, or AVIF · max 8MB each · up to 10 plans</span>
          <input
            id="newFloorPlans"
            name="newFloorPlans"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple
            className="sr-only"
          />
        </label>
      </Card>

      <Card title="Images" description="JPG, PNG, WebP, GIF, or AVIF · max 8MB each · up to 30 images total (20 per upload).">
        {existing.length ? (
          <div className="mb-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Current images</p>
              <p className="text-xs text-slate-500">{existing.filter((img) => !removed.has(img.id || "")).length} kept</p>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {existing.map((img) => {
                const isRemoved = removed.has(img.id || "");
                const isCover = existing.find((item) => !removed.has(item.id || ""))?.id === img.id;
                return (
                  <div
                    key={img.id || img.url}
                    className={`group relative overflow-hidden rounded-xl border bg-slate-100 transition ${
                      isRemoved ? "border-red-200 opacity-50" : "border-slate-200"
                    }`}
                  >
                    <img src={img.url} alt={img.alt || p?.title || ""} className="h-24 w-full object-cover sm:h-28" />
                    {isCover ? (
                      <span className="absolute left-2 top-2 rounded-md bg-slate-900/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        Cover
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => toggleRemove(img.id || "")}
                      className={`absolute inset-x-2 bottom-2 rounded-lg px-2 py-1.5 text-xs font-semibold shadow-sm backdrop-blur transition ${
                        isRemoved
                          ? "bg-white/95 text-slate-700 hover:bg-white"
                          : "bg-red-600/90 text-white hover:bg-red-600"
                      }`}
                    >
                      {isRemoved ? "Undo remove" : "Remove"}
                    </button>
                    {isRemoved ? <input type="hidden" name="removeImage" value={img.id || img.url} /> : null}
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Removed images are deleted from the server when you save. The first image is used as the cover.
            </p>
          </div>
        ) : null}

        <label htmlFor="newImages" className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition hover:border-brand/50 hover:bg-brand/5">
          <svg className="h-8 w-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" d="M12 16V4m0 0 4 4m-4-4-4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
          </svg>
          <span className="mt-2 text-sm font-medium text-slate-700">Click to add images</span>
          <span className="mt-0.5 text-xs text-slate-500">Select several at once. New images are added after the current ones.</span>
          <input
            ref={fileInputRef}
            id="newImages"
            name="newImages"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple
            className="sr-only"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>

        {previews.length ? (
          <div className="mt-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{previews.length} new selected</p>
              <button type="button" onClick={() => setNewFiles([])} className="text-xs font-medium text-slate-500 hover:text-red-600">
                Clear all
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {previews.map((item, index) => (
                <div key={item.url} className="group relative overflow-hidden rounded-xl border border-teal-200 bg-slate-100">
                  <img src={item.url} alt={item.name} className="h-24 w-full object-cover sm:h-28" />
                  <span className="absolute left-2 top-2 rounded-md bg-teal-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                    New
                  </span>
                  <button
                    type="button"
                    onClick={() => setNewFiles((files) => files.filter((_, i) => i !== index))}
                    className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-slate-900/70 text-white backdrop-blur transition hover:bg-red-600"
                    aria-label={`Remove ${item.name}`}
                  >
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <p className={`mt-3 text-xs ${existing.filter((img) => !removed.has(img.id || "")).length + newFiles.length > 30 ? "font-medium text-red-600" : "text-slate-500"}`}>
          {existing.filter((img) => !removed.has(img.id || "")).length + newFiles.length} of 30 images. The first image becomes the cover and the detail page shows the rest in a slider.
        </p>
      </Card>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <button type="submit" className="btn-primary">{p ? "Save changes" : "Create listing"}</button>
        <a href="/admin/listings" className="btn-outline">Cancel</a>
        <span className="ml-auto text-xs text-slate-500">{p ? `Listing #${p.id}` : "New listing"}</span>
      </div>
    </form>
  );
}
