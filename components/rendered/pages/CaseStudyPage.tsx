import { RenderedMain } from "@/components/rendered/RenderedMain";
import { Fragment, type ReactNode } from "react";
import { getWorkBySlug, workItems } from "@/lib/workData";
import { itemIds } from "@/lib/contentOverrides";
import { workPageLabels } from "@/lib/workPageContent";
import { caseStudyEyebrow, caseStudyMeta, caseStudySections } from "@/lib/caseStudySections";
import { renderedCaseStudyNavLabel } from "@/lib/renderedChrome";
import { Content, ContentItem, ContentList, ContentParagraphs, Headline } from "@/components/rendered/Content";
import { Mark } from "@/components/rendered/Mark";
import { BackLink } from "@/components/rendered/BackLink";
import { SectionIndex, sectionAnchor } from "@/components/rendered/SectionIndex";
import { FloatingBack } from "@/components/rendered/FloatingBack";
import { WorkPreview } from "@/components/rendered/WorkPreview";
import { CaseStudyFigure } from "@/components/rendered/CaseStudyFigure";

export function CaseStudyPage({ slug }: { slug: string }) {
  const work = getWorkBySlug(slug);
  if (!work) return null;

  const k = (path: string) => `work.${slug}.${path}`;
  const sections = caseStudySections(work);
  // The first screenshot leads the page, right under the header. Some go with the part of the story they show (`after`),
  // and the gallery has the rest. Every one keeps its index: that is what the canvas knows it by.
  const images = (sections.find((s) => s.kind === "gallery")?.images ?? []).map((image, index) => ({ image, index }));
  const [lead, ...others] = images;
  const placed = (after: string) => others.filter(({ image }) => image.after === after);
  const gallery = others.filter(({ image }) => !image.after);
  const indexed = sections.flatMap(({ id, heading }) => (heading ? [{ id, heading }] : []));
  const index = workItems.findIndex((w) => w.slug === slug);
  const neighbours = [workItems[index - 1], workItems[index + 1]].filter(Boolean);

  const meta = caseStudyMeta(work);
  const eyebrow = caseStudyEyebrow(work);

  return (
    <RenderedMain path={`/rendered/work/${slug}`} page="case" project={slug}>
      <FloatingBack href="/rendered/work" k={k("labels.back")} fallback={workPageLabels.back} />

      <div className="r-case-top">
        <BackLink href="/rendered/work">
          <Content k={k("labels.back")} fallback={workPageLabels.back} />
        </BackLink>

        <header className="r-case-intro">
          <div className="r-case-head">
            <Mark slug={slug} company={work.company} size="lg" />
            <div className="r-case-name">
              <Headline as="p" className="r-small" kind={eyebrow.field} k={k(eyebrow.field)} fallback={eyebrow.text} />
              <Headline k={k("title")} fallback={work.title} className="r-title" />
            </div>
          </div>
          <p className="r-lede r-case-lede">
            <Content k={k("tagline")} fallback={work.tagline} />
          </p>
          <dl className={meta.length > 3 ? "r-meta r-meta-pairs" : "r-meta"}>
            {meta.map(({ name, value }) => (
              <div key={name} className="r-meta-item">
                <dt className="r-mono-small">
                  <Content k={k(`labels.${name}`)} fallback={workPageLabels[name]} />
                </dt>
                <dd>
                  <span>
                    <Content k={k(name)} fallback={value} />
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </header>

        {/* Without screenshots the pencil drawing leads. The quiet style has no picture here. */}
        {!lead && <WorkPreview item={work} />}
      </div>

      {lead && (
        <ContentItem id={itemIds.caseStudyImage(slug, lead.index)}>
          <CaseStudyFigure image={lead.image} lead className="r-lead r-wide" />
        </ContentItem>
      )}

      <div className="r-case-body">
        <SectionIndex sections={indexed} />
        {sections.map((section) => {
          const heading = section.heading && (
            <h2 className="r-label">
              <Content k={section.heading.key} fallback={section.heading.fallback} />
            </h2>
          );
          let content: ReactNode;
          if (section.kind === "text") {
            content = <ContentParagraphs k={section.body.key} fallback={section.body.fallback} />;
          } else if (section.kind === "list") {
            content = <ContentList k={section.list.key} fallback={section.list.fallback} />;
          } else if (section.kind === "process") {
            content = (
              <ol className="r-steps">
                {section.steps.map((step) => (
                  <li key={step.key}>
                    <Content k={step.key} fallback={step.fallback} />
                  </li>
                ))}
              </ol>
            );
          } else {
            content = (
              <div className="r-tray r-wide">
                {gallery.map(({ image, index }) => (
                  <ContentItem key={image.src} id={itemIds.caseStudyImage(slug, index)}>
                    <CaseStudyFigure image={image} />
                  </ContentItem>
                ))}
              </div>
            );
          }
          return (
            <Fragment key={section.id}>
              <section id={sectionAnchor(section.id)} className="r-block" data-section={section.id.replace(/-\d+$/, "")}>
                {heading}
                {content}
              </section>
              {placed(section.id).map(({ image, index }) => (
                <ContentItem key={image.src} id={itemIds.caseStudyImage(slug, index)}>
                  <CaseStudyFigure image={image} className="r-placed r-wide" />
                </ContentItem>
              ))}
            </Fragment>
          );
        })}
      </div>

      <nav className="r-rows r-rows-pair" aria-label={renderedCaseStudyNavLabel}>
        {neighbours.map((item) => (
          <div key={item.slug} className="r-card" data-project={item.slug}>
            <a href={`/rendered/work/${item.slug}`} className="r-row">
              <span className="r-row-lead">
                <Mark slug={item.slug} company={item.company} />
                <span className="r-row-title">
                  <Content k={`work.${item.slug}.company`} fallback={item.company} />
                  <span className="r-row-title-sub">
                    <Content k={`work.${item.slug}.title`} fallback={item.title} />
                  </span>
                </span>
              </span>
            </a>
            <WorkPreview item={item} />
          </div>
        ))}
      </nav>

      <div className="r-end">
        <div className="r-btn-wrap">
          <a href="/rendered/contact" className="r-btn">
            <Content k={k("labels.contactCta")} fallback={workPageLabels.contactCta} />
          </a>
        </div>
      </div>
    </RenderedMain>
  );
}
