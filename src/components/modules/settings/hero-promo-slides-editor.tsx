"use client"

import React from "react"
import { IconPlus, IconTrash } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ImageUpload } from "@/components/ui/image-upload"
import type { HeroPromoSlide } from "@/lib/api/types"

interface HeroPromoSlidesEditorProps {
  slides: HeroPromoSlide[]
  transitionSeconds: number
  onChangeSlides: (slides: HeroPromoSlide[]) => void
  onChangeTransitionSeconds: (seconds: number) => void
}

export function HeroPromoSlidesEditor({
  slides,
  transitionSeconds,
  onChangeSlides,
  onChangeTransitionSeconds,
}: HeroPromoSlidesEditorProps) {
  const handleAddSlide = () => {
    onChangeSlides([
      ...slides,
      {
        id: `slide-${Date.now()}`,
        eyebrow: "Published Book",
        title: "",
        subtitle: "",
        description: "",
        imageUrl: "/images/image.png",
        ctaLabel: "Read Book Details",
        ctaHref: "/books/emon-jodi-hoto",
        secondaryCtaLabel: "",
        secondaryCtaHref: "",
        is3DBook: true,
      },
    ])
  }

  const updateSlide = (idx: number, patch: Partial<HeroPromoSlide>) => {
    onChangeSlides(slides.map((s, i) => (i === idx ? { ...s, ...patch } : s)))
  }

  const removeSlide = (idx: number) => {
    onChangeSlides(slides.filter((_, i) => i !== idx))
  }

  return (
    <div className="space-y-4 rounded-lg border bg-muted/15 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Hero Book / Promo Banner (Fade Showcase)
          </h4>
          <p className="text-xs text-muted-foreground">
            After the portrait fades out, these promo slides fade in using the same 2-column layout. Keep 0 for portrait only, 1 for a single book promo, or add multiple slides.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <Label className="text-xs whitespace-nowrap">Fade (sec)</Label>
            <Input
              type="number"
              min={2}
              max={30}
              className="w-16"
              value={transitionSeconds}
              onChange={(e) => onChangeTransitionSeconds(Math.max(2, Number(e.target.value) || 6))}
            />
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleAddSlide}>
            <IconPlus className="mr-1 size-3.5" />
            Add Book / Promo Slide
          </Button>
        </div>
      </div>

      {slides.length === 0 ? (
        <div className="rounded-md border border-dashed bg-background/60 p-4 text-center text-xs text-muted-foreground">
          No promo slides added yet. Click <strong>Add Book / Promo Slide</strong> to showcase your book in 3D after the hero portrait fades out.
        </div>
      ) : (
        <div className="space-y-4">
          {slides.map((slide, idx) => (
            <div key={slide.id || idx} className="space-y-3 rounded-md border bg-background p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Promo Slide #{idx + 1}
                </span>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={slide.is3DBook ?? true}
                      onChange={(e) => updateSlide(idx, { is3DBook: e.target.checked })}
                    />
                    <span>3D Book View</span>
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeSlide(idx)}
                  >
                    <IconTrash className="size-4 text-destructive" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Title</Label>
                  <Input
                    value={slide.title}
                    onChange={(e) => updateSlide(idx, { title: e.target.value })}
                    placeholder="এমন যদি হতো"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Subtitle / Genre</Label>
                  <Input
                    value={slide.subtitle || ""}
                    onChange={(e) => updateSlide(idx, { subtitle: e.target.value })}
                    placeholder="মহাজাগতিক একাকীত্ব ও মানবিক অনুভূতির কল্পবিজ্ঞান আখ্যান"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs">Description</Label>
                  <textarea
                    rows={2}
                    value={slide.description}
                    onChange={(e) => updateSlide(idx, { description: e.target.value })}
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Primary Button Label</Label>
                  <Input
                    value={slide.ctaLabel}
                    onChange={(e) => updateSlide(idx, { ctaLabel: e.target.value })}
                    placeholder="Read Book Details"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Primary Button URL</Label>
                  <Input
                    value={slide.ctaHref}
                    onChange={(e) => updateSlide(idx, { ctaHref: e.target.value })}
                    placeholder="/books/emon-jodi-hoto"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Secondary Link Label (optional)</Label>
                  <Input
                    value={slide.secondaryCtaLabel || ""}
                    onChange={(e) => updateSlide(idx, { secondaryCtaLabel: e.target.value })}
                    placeholder="Order on Rokomari"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Secondary Link URL (optional)</Label>
                  <Input
                    value={slide.secondaryCtaHref || ""}
                    onChange={(e) => updateSlide(idx, { secondaryCtaHref: e.target.value })}
                    placeholder="https://www.rokomari.com/book/439775/emon-jodi-hoto"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <ImageUpload
                    label="Book Cover / Slide Image"
                    value={slide.imageUrl}
                    onChange={(path) => updateSlide(idx, { imageUrl: path })}
                    module="site"
                    folderKey="identity"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
