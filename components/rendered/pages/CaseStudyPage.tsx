import { RenderedMain } from "@/components/rendered/RenderedMain";
import { getWorkBySlug, workItems } from "@/lib/workData";
import { itemIds } from "@/lib/contentOverrides";
import { workPageLabels } from "@/lib/workPageContent";
import { caseStudyEyebrow, caseStudyMeta, caseStudySections } from "@/lib/caseStudySections";
import { renderedCaseStudyNavLabel } from "@/lib/renderedChrome";
import { Content, ContentItem, ContentList, ContentParagraphs } from "@/components/rendered/Content";
import { Mark } from "@/components/rendered/Mark";
import { BackLink } from "@/components/rendered/BackLink";
import { SectionIndex, sectionAnchor } from "@/components/rendered/SectionIndex";
import { FloatingBack } from "@/components/rendered/FloatingBack";
import { CaseStudyGallery, CaseStudyLeadImage } from "@/components/ui/CaseStudyGallery";

export function CaseStudyPage({ slug }: { slug: string }) {
  const work = getWorkBySlug(slug);
  if (!work) return null;

  const k = (path: string) => `work.${slug}.${path}`;
  const sections = caseStudySections(work);
  // The first screenshot leads the page, right under the header; the gallery shows the rest.
  const gallery = sections.find((s) => s.kind === "gallery");
  const lead = gallery?.images[0];
  const indexed = sections.flatMap(({ id, heading }) => (heading ? [{ id, heading }] : []));
  const index = workItems.findIndex((w) => w.slug === slug);
  const neighbours = [workItems[index - 1], workItems[index + 1]].filter(Boolean);

  const meta = caseStudyMeta(work);
  const eyebrow = caseStudyEyebrow(work);

  return (
    <RenderedMain path={`/rendered/work/${slug}`}>
      <FloatingBack href="/rendered/work" k={k("labels.back")} fallback={workPageLabels.back} />

      <BackLink href="/rendered/work">
        <Content k={k("labels.back")} fallback={workPageLabels.back} />
      </BackLink>

      <header>
        <div className="r-case-head">
          <Mark slug={slug} company={work.company} size="lg" />
          <div>
            <p className="r-small">
              <Content k={k(eyebrow.field)} fallback={eyebrow.text} />
            </p>
            <h1 className="r-title">
              <Content k={k("title")} fallback={work.title} />
            </h1>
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

      {gallery && lead && (
        <ContentItem id={itemIds.caseStudyImage(slug, 0)}>
          <CaseStudyLeadImage
            image={lead}
            className="r-lead r-wide"
            caption={<Content k={gallery.captions[0].key} fallback={gallery.captions[0].fallback} />}
          />
        </ContentItem>
      )}

      <div className="r-case-body">
        <SectionIndex sections={indexed} />
        {sections.map((section) => {
          if (section.kind === "text") {
            return (
              <section key={section.id} id={sectionAnchor(section.id)} className="r-block">
                {section.heading && (
                  <h2 className="r-label">
                    <Content k={section.heading.key} fallback={section.heading.fallback} />
                  </h2>
                )}
                <ContentParagraphs k={section.body.key} fallback={section.body.fallback} />
              </section>
            );
          }
          if (section.kind === "list") {
            return (
              <section key={section.id} id={sectionAnchor(section.id)} className="r-block">
                <h2 className="r-label">
                  <Content k={section.heading.key} fallback={section.heading.fallback} />
                </h2>
                <ContentList k={section.list.key} fallback={section.list.fallback} />
              </section>
            );
          }
          if (section.kind === "process") {
            return (
              <section key={section.id} id={sectionAnchor(section.id)} className="r-block">
                <h2 className="r-label">
                  <Content k={section.heading.key} fallback={section.heading.fallback} />
                </h2>
                <ol className="r-steps">
                  {section.steps.map((step) => (
                    <li key={step.key}>
                      <Content k={step.key} fallback={step.fallback} />
                    </li>
                  ))}
                </ol>
              </section>
            );
          }
          return (
            <section key={section.id} id={sectionAnchor(section.id)} className="r-block">
              <h2 className="r-label">
                <Content k={section.heading.key} fallback={section.heading.fallback} />
              </h2>
              <div className="r-tray r-wide">
                <CaseStudyGallery
                  images={section.images}
                  from={1}
                  itemId={(i) => itemIds.caseStudyImage(slug, i)}
                  caption={(i) => <Content k={section.captions[i].key} fallback={section.captions[i].fallback} />}
                />
              </div>
            </section>
          );
        })}
      </div>

      <nav className="r-rows r-rows-pair" aria-label={renderedCaseStudyNavLabel}>
        {neighbours.map((item) => (
          <a key={item.slug} href={`/rendered/work/${item.slug}`} className="r-row">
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
