import {
  hero,
  blogPosts,
  designPrinciples,
  team,
  skills,
  testimonial,
  footerClosing,
  featuredWorkHeading,
  viewAllWorkLabel,
  blogHeading,
} from "./landingContent";
import { workPageLabels } from "./workPageContent";
import { caseStudyEyebrow, caseStudyMeta, caseStudySections } from "./caseStudySections";
import {
  aboutTitle,
  aboutParagraphs,
  aboutOutro,
  aboutFooterText,
} from "./aboutContent";
import {
  contactTitle,
  contactSubtitle,
  contactEmail,
  socials,
} from "./contactContent";
import {
  workTitle,
  workSubtitle,
  archiveTitle,
  archiveSubtitle,
} from "./workListingContent";
import {
  getMainWork,
  getArchivedWork,
  getWorkBySlug,
  type WorkItem,
} from "./workData";

export function generateLandingMarkdown(): string {
  const featured = getMainWork().filter((item) => item.featured);
  const lines: string[] = [];

  lines.push(`# ${hero.name}`);
  lines.push("");
  lines.push(`${hero.greeting}`);
  lines.push("");
  lines.push(hero.subtitle.replace("\n", ". "));
  lines.push("");

  lines.push(`## ${featuredWorkHeading}`);
  lines.push("");
  for (const item of featured) {
    lines.push(`### [${item.company}: ${item.title}](/work/${item.slug})`);
    lines.push("");
    lines.push(item.tagline);
    lines.push("");
  }

  lines.push(`[${viewAllWorkLabel}](/work)`);
  lines.push("");

  lines.push(`## ${blogHeading}`);
  lines.push("");
  for (const post of blogPosts) {
    lines.push(`- [${post.title}](${post.href}): ${post.description}`);
  }
  lines.push("");

  lines.push("## My design principles");
  lines.push("");
  for (const p of designPrinciples) {
    lines.push(`- ${p}`);
  }
  lines.push("");

  lines.push(`## ${team.title}`);
  lines.push("");
  lines.push(team.subtitle);
  lines.push("");

  lines.push("## Core capabilities");
  lines.push("");
  for (const s of skills) {
    lines.push(`- ${s.label}`);
  }
  lines.push("");

  lines.push(`## ${testimonial.heading}`);
  lines.push("");
  lines.push(`> ${testimonial.quote}`);
  lines.push("");

  lines.push("---");
  lines.push("");
  lines.push(footerClosing);
  lines.push("");
  lines.push("[Say hello →](/contact)");

  return lines.join("\n");
}

export function generateAboutMarkdown(): string {
  const lines: string[] = [];

  lines.push(`# ${aboutTitle}`);
  lines.push("");

  for (const p of aboutParagraphs) {
    lines.push(p);
    lines.push("");
  }

  lines.push(aboutOutro);
  lines.push("");
  lines.push("---");
  lines.push("");
  lines.push(aboutFooterText);
  lines.push("");
  lines.push("[Say hello →](/contact)");

  return lines.join("\n");
}

export function generateContactMarkdown(): string {
  const lines: string[] = [];

  lines.push(`# ${contactTitle}`);
  lines.push("");
  lines.push(contactSubtitle.replace("\n", " "));
  lines.push("");

  lines.push("## Email");
  lines.push("");
  lines.push(`[${contactEmail}](mailto:${contactEmail})`);
  lines.push("");

  lines.push("## Find me elsewhere");
  lines.push("");
  for (const s of socials) {
    lines.push(`- [${s.label}](${s.url})`);
  }

  return lines.join("\n");
}

export function generateWorkListingMarkdown(): string {
  const mainWork = getMainWork();
  const archived = getArchivedWork();
  const lines: string[] = [];

  lines.push(`# ${workTitle}`);
  lines.push("");
  lines.push(workSubtitle);
  lines.push("");

  for (const item of mainWork) {
    lines.push(`## [${item.company}: ${item.title}](/work/${item.slug})`);
    lines.push("");
    lines.push(item.tagline);
    lines.push("");
  }

  lines.push(`## ${archiveTitle}`);
  lines.push("");
  lines.push(archiveSubtitle);
  lines.push("");

  for (const item of archived) {
    lines.push(`### [${item.company}: ${item.title}](/work/${item.slug})`);
    lines.push("");
    lines.push(item.tagline);
    lines.push("");
  }

  return lines.join("\n");
}

function workItemToMarkdown(data: WorkItem): string {
  const lines: string[] = [];
  const pushText = (text: string) => {
    lines.push(text.split(/\n{2,}/).map((paragraph) =>
      paragraph.split("\n").map((line, index, all) =>
        index < all.length - 1 ? `${line}  ` : line,
      ).join("\n"),
    ).join("\n\n"));
  };

  const pushImages = (images: NonNullable<WorkItem["atAGlanceImages"]>) => {
    for (const image of images) {
      lines.push(`![${image.alt}](${image.src})`);
      lines.push("");
      lines.push(`*${image.caption}*`);
      lines.push("");
    }
  };

  lines.push(`# ${data.title}`);
  lines.push("");
  lines.push(`**${caseStudyEyebrow(data).text}**: ${data.tagline}`);
  lines.push("");

  lines.push("| | |");
  lines.push("|---|---|");
  for (const { name, value } of caseStudyMeta(data)) {
    lines.push(`| **${workPageLabels[name]}** | ${value} |`);
  }
  lines.push("");

  if (data.layoutFormat !== "story") {
    lines.push(`## ${data.overviewTitle ?? workPageLabels.overview}`);
    lines.push("");
    pushText(data.overview);
    lines.push("");
  }

  if (data.layoutFormat === "story") {
    for (const section of caseStudySections(data)) {
      if (section.heading) {
        lines.push(`## ${section.heading.fallback}`);
        lines.push("");
      }
      if (section.kind === "text") {
        pushText(section.body.fallback);
        lines.push("");
      }
      if (section.kind === "gallery") pushImages(section.images);
    }
  } else if (data.previewText) {
    pushText(data.previewText);
    lines.push("");
  } else {
    lines.push(`## ${data.challengeTitle ?? workPageLabels.challenge}`);
    lines.push("");
    pushText(data.challenge);
    lines.push("");

    if (data.processIntro) {
      lines.push(`## ${workPageLabels.designProcess}`);
      lines.push("");
      pushText(data.processIntro);
      lines.push("");
    }

    lines.push(`## ${data.processTitle ?? workPageLabels.process}`);
    lines.push("");
    data.process.forEach((step, i) => {
      lines.push(`${i + 1}. ${step}`);
    });
    lines.push("");

    if (data.approach.trim()) {
      lines.push(`## ${workPageLabels.approach}`);
      lines.push("");
      pushText(data.approach);
      lines.push("");
    }

    if (data.keyContributions.length > 0) {
      lines.push(`## ${workPageLabels.keyContributions}`);
      lines.push("");
      for (const item of data.keyContributions) {
        lines.push(`- ${item}`);
      }
      lines.push("");
    }

    for (const section of data.additionalSections ?? []) {
      lines.push(`## ${section.title}`);
      lines.push("");
      pushText(section.body);
      lines.push("");
    }

    lines.push(`## ${workPageLabels.outcome}`);
    lines.push("");
    pushText(data.outcome);
    lines.push("");

    if (data.showAtAGlance || data.atAGlanceImages?.length) {
      lines.push(`## ${workPageLabels.atAGlance}`);
      lines.push("");
      pushImages(data.atAGlanceImages ?? []);
    }

    if (data.learnings || data.learningPoints) {
      lines.push(`## ${workPageLabels.learned}`);
      lines.push("");
      if (data.learningPoints) {
        data.learningPoints.forEach((point) => lines.push(`- ${point}`));
      } else if (data.learnings) {
        pushText(data.learnings);
      }
      lines.push("");
    }
  }

  lines.push("---");
  lines.push("");
  lines.push("[Contact me →](/contact) · [Back to work →](/work)");

  return lines.join("\n");
}

export function generateWorkDetailMarkdown(slug: string): string | null {
  const data = getWorkBySlug(slug);
  if (!data) return null;
  return workItemToMarkdown(data);
}

export function generateMarkdownForPath(path: string): string | null {
  const normalized = path.replace(/^\/+|\/+$/g, "");

  if (normalized === "" || normalized === "index") {
    return generateLandingMarkdown();
  }
  if (normalized === "about") {
    return generateAboutMarkdown();
  }
  if (normalized === "contact") {
    return generateContactMarkdown();
  }
  if (normalized === "work") {
    return generateWorkListingMarkdown();
  }
  if (normalized.startsWith("work/")) {
    const slug = normalized.replace("work/", "");
    return generateWorkDetailMarkdown(slug);
  }

  return null;
}
