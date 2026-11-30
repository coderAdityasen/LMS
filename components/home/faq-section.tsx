"use client";

import { useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

interface FAQItem {
  q: string;
  a: string;
}

const FAQS: FAQItem[] = [
  {
    q: "Why should I choose Eminence Career Solution?",
    a: "Eminence Career Solution offers practical, industry-designed course curricula paired with 1:1 mentorship and comprehensive certification prep materials mapped directly to official vendor standards (AWS, Microsoft Azure, CompTIA, PMI).",
  },
  {
    q: "What is the validity of the courses and when can I access them?",
    a: "All enrolled courses come with Lifetime Validity. You can access the lecture notes, lesson PDFs, curriculum guides, and resources at any time on your own schedule from any mobile or desktop device.",
  },
  {
    q: "How can I access my Mentors and get support?",
    a: "Mentors are accessible daily via our dedicated doubt-solving portal and community channels. You can submit questions, debug technical challenges, or connect with instructors for guidance.",
  },
  {
    q: "Are the courses self-paced or live?",
    a: "Our courses are self-paced, allowing you to learn without scheduling conflicts or time pressure. Combined with daily doubt support and mentorship, you get the flexibility of on-demand study with the benefits of personalized guidance.",
  },
  {
    q: "Will these courses prepare me for official certification exams?",
    a: "Yes. Every course in our catalog covers 100% of the official exam syllabus domains (e.g. AWS Solutions Architect, Azure AZ-104, CompTIA Security+, PMP). Lesson notes and practice modules are geared directly toward helping you pass your exam on the first attempt.",
  },
  {
    q: "What payment methods are supported?",
    a: "We support all major international credit/debit cards, Net Banking, and secure online payment gateways in USD and local currencies.",
  },
];

export function FaqSection() {
  const [openItem, setOpenItem] = useState<string | null>(FAQS[0].q);

  const toggle = (question: string) => {
    setOpenItem((prev) => (prev === question ? null : question));
  };

  return (
    <section id="faq" className="scroll-mt-12 border-t border-line bg-canvas py-16 md:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Reveal direction="up" className="mb-12 space-y-3 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3.5 py-1 text-xs font-bold text-brand-text">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Got Questions?</span>
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-5xl">
            Frequently Asked <span className="text-brand-text">Questions</span>
          </h2>
          <p className="mx-auto max-w-xl text-sm text-muted sm:text-base">
            Everything you need to know about our certification curriculum, mentorship, and learning formats.
          </p>
        </Reveal>

        <div className="space-y-4">
          {FAQS.map((faq, index) => {
            const isOpen = openItem === faq.q;

            return (
              <Reveal key={faq.q} direction="up" delay={index * 45}>
                <div
                  className={`overflow-hidden rounded-2xl border bg-elevated transition-all duration-300 ${
                    isOpen
                      ? "border-brand/50 shadow-lg shadow-brand/5 ring-1 ring-brand/20"
                      : "border-line shadow-xs hover:border-brand/30 hover:shadow-md"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggle(faq.q)}
                    aria-expanded={isOpen}
                    className="group flex w-full items-center justify-between p-5 text-left font-bold text-ink transition-colors duration-200 sm:p-6"
                  >
                    <span
                      className={`pr-4 text-sm transition-colors duration-200 sm:text-base ${
                        isOpen ? "text-brand-text" : "text-ink group-hover:text-brand-text"
                      }`}
                    >
                      {faq.q}
                    </span>

                    <span
                      className={`ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300 ease-out ${
                        isOpen
                          ? "rotate-45 bg-brand text-white shadow-sm shadow-brand/25"
                          : "bg-brand-soft text-brand-text group-hover:bg-brand group-hover:text-white"
                      }`}
                    >
                      <Plus className="h-4 w-4 stroke-[2.5]" />
                    </span>
                  </button>

                  <div
                    className={`grid transition-all duration-300 ease-in-out ${
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="border-t border-line px-5 pb-6 pt-3 text-xs leading-relaxed text-muted sm:px-6 sm:pb-6 sm:text-sm">
                        {faq.a}
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
