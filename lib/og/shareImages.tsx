/** The image shown when a page is shared (1200x630 PNG), for every public page. Drawn once, at build time. */
import { readFile } from "node:fs/promises";
import type { ReactNode } from "react";
import satori from "satori";
import sharp from "sharp";
import { workItems } from "../workData";
import { EnvelopeDoodle, FaceDoodle, OG_SIZE, OgTemplate, PencilDoodle, SpeechBubbleDoodle, StackedPapersDoodle } from "./template";

/** By page path. */
export const shareImages: Record<string, ReactNode> = {
  "/": (
    <OgTemplate
      seed="og-landing"
      eyebrow="Portfolio"
      title="Prerita Yadav"
      subtitle="Product Designer & Creative Thinker. UX research, interface design, design systems."
      url="preritayadav.com"
      doodle={<SpeechBubbleDoodle seed="og-landing-doodle" />}
    />
  ),
  "/work": (
    <OgTemplate
      seed="og-work"
      eyebrow="Selected Work"
      title="Case Studies"
      subtitle="UX research, interface design, and design systems for Fitpass, Ema, Abhiloans, Epic, and more."
      url="preritayadav.com/work"
      doodle={<StackedPapersDoodle seed="og-work-doodle" />}
    />
  ),
  "/about": (
    <OgTemplate
      seed="og-about"
      eyebrow="About"
      title="Hi, I'm Prerita."
      subtitle="Product Designer with a decade in finance, 26 countries explored, and a passion for human-centered design."
      url="preritayadav.com/about"
      doodle={<FaceDoodle seed="og-about-doodle" />}
    />
  ),
  "/contact": (
    <OgTemplate
      seed="og-contact"
      eyebrow="Contact"
      title="Get in touch"
      subtitle="hello@preritayadav.com"
      url="preritayadav.com/contact"
      doodle={<EnvelopeDoodle seed="og-contact-doodle" />}
    />
  ),
  ...Object.fromEntries(
    workItems.map((work) => [
      `/work/${work.slug}`,
      <OgTemplate
        key={work.slug}
        seed={`og-work-${work.slug}`}
        eyebrow={`${work.company} · ${work.role}`}
        title={work.title}
        subtitle={work.tagline}
        url={`preritayadav.com/work/${work.slug}`}
        doodle={<PencilDoodle seed={`og-work-${work.slug}-doodle`} />}
      />,
    ])
  ),
};

const font = readFile("lib/og/Geist-Regular.ttf");

export async function renderShareImage(path: string) {
  const svg = await satori(shareImages[path], { ...OG_SIZE, fonts: [{ name: "Geist", data: await font, weight: 400, style: "normal" }] });
  return sharp(Buffer.from(svg)).png().toBuffer();
}
