"use client";

import { useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";
import { VideoModal } from "./video-modal";

interface VideoReviewItem {
  id: string;
  name: string;
  role: string;
  avatar: string;
  thumbnail: string;
  videoDuration: string;
}

const REVIEWS: VideoReviewItem[] = [
  {
    id: "1",
    name: "Salman",
    role: "Student",
    avatar: "S",
    thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
    videoDuration: "1:00",
  },
  {
    id: "2",
    name: "Apeksha",
    role: "Student",
    avatar: "A",
    thumbnail: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    videoDuration: "1:00",
  },
  {
    id: "3",
    name: "Naveen",
    role: "Student",
    avatar: "N",
    thumbnail: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
    videoDuration: "1:00",
  },
  {
    id: "4",
    name: "Shadab Ahmed",
    role: "Student",
    avatar: "S",
    thumbnail: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80",
    videoDuration: "1:00",
  },
];

export function VideoTestimonialsSection() {
  const [selectedReview, setSelectedReview] = useState<VideoReviewItem | null>(null);

  return (
    <section className="border-t border-line bg-canvas py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal direction="up" className="mb-12 space-y-3 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-5xl">
            Video Reviews from
            <br />
            <span className="text-brand-text">Our Students!</span>
          </h2>
          <p className="mx-auto max-w-xl text-sm text-muted sm:text-base">
            Listen to unfiltered feedback and internship transition stories from our community.
          </p>
        </Reveal>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-4 lg:gap-6">
          {REVIEWS.map((review, index) => (
            <Reveal key={review.id} direction="up" delay={index * 75}>
              <button
                type="button"
                onClick={() => setSelectedReview(review)}
                className="group flex w-full cursor-pointer flex-col items-center text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand rounded-3xl"
              >
                <div className="relative aspect-[9/14] w-full overflow-hidden rounded-3xl border border-line bg-slate-900 shadow-lg transition-all duration-300 group-hover:-translate-y-1 group-hover:border-brand/50 group-hover:shadow-xl">
                  <Image
                    src={review.thumbnail}
                    alt={review.name}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
                  />

                  <div className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
                    {review.videoDuration}
                  </div>

                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-brand shadow-lg transition duration-300 group-hover:scale-110 group-hover:bg-brand group-hover:text-white">
                      <Play className="h-5 w-5 translate-x-0.5 fill-current" />
                    </div>
                  </div>

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 to-transparent" />
                </div>

                <div className="mt-3 text-center">
                  <h4 className="text-base font-bold text-ink transition group-hover:text-brand-text">
                    {review.name}
                  </h4>
                  <p className="text-xs font-semibold text-muted">{review.role}</p>
                </div>
              </button>
            </Reveal>
          ))}
        </div>
      </div>

      <VideoModal
        isOpen={Boolean(selectedReview)}
        onClose={() => setSelectedReview(null)}
        title={selectedReview ? `Video Review by ${selectedReview.name}` : "Student Video Review"}
      />
    </section>
  );
}
