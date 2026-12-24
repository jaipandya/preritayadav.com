import { CaseStudyGallery } from "@/components/ui/CaseStudyGallery";
import type { WorkItem } from "@/lib/workData";
import { workPageLabels } from "@/lib/workPageContent";
import { caseStudyEyebrow, caseStudyMeta, caseStudySections } from "@/lib/caseStudySections";
import { Fragment } from "react";

function TextContent({ text }: { text: string }) {
  return text.split(/\n{2,}/).map((paragraph, index) => (
    <p key={index} style={{ whiteSpace: "pre-line" }}>{paragraph}</p>
  ));
}

/** Story case studies: every section in the order the canvas shows it. */
function StorySections({ work }: { work: WorkItem }) {
  return caseStudySections(work).map((section) => (
    <section key={section.id} aria-label={section.heading?.fallback}>
      {section.heading && <h2>{section.heading.fallback}</h2>}
      {section.kind === "text" && <TextContent text={section.body.fallback} />}
      {section.kind === "gallery" && <CaseStudyGallery images={section.images} />}
    </section>
  ));
}

/** The text of a case study as plain HTML, for the hidden article of its sketch page. Never hydrated. */
export function CaseStudyArticle({ data }: { data: WorkItem }) {
  return (
    <>
      <header>
        <p>{caseStudyEyebrow(data).text}</p>
        <h1>{data.title}</h1>
        <p>{data.tagline}</p>
      </header>

      <dl>
        {caseStudyMeta(data).map(({ name, value }) => (
          <Fragment key={name}>
            <dt>{workPageLabels[name]}</dt>
            <dd>{value}</dd>
          </Fragment>
        ))}
      </dl>

      {data.layoutFormat !== "story" && (
        <section aria-label={data.overviewTitle ?? workPageLabels.overview}>
          <h2>{data.overviewTitle ?? workPageLabels.overview}</h2>
          <TextContent text={data.overview} />
        </section>
      )}

      {data.layoutFormat === "story" ? (
        <StorySections work={data} />
      ) : data.previewText ? (
        <section aria-label="Project preview">
          <TextContent text={data.previewText} />
        </section>
      ) : (
        <>
          <section aria-label={data.challengeTitle ?? workPageLabels.challenge}>
            <h2>{data.challengeTitle ?? workPageLabels.challenge}</h2>
            <TextContent text={data.challenge} />
          </section>

          {data.processIntro && (
            <section aria-label={workPageLabels.designProcess}>
              <h2>{workPageLabels.designProcess}</h2>
              <TextContent text={data.processIntro} />
            </section>
          )}

          <section aria-label={data.processTitle ?? workPageLabels.process}>
            <h2>{data.processTitle ?? workPageLabels.process}</h2>
            <ol>
              {data.process.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </section>

          {data.approach.trim() && (
            <section aria-label={workPageLabels.approach}>
              <h2>{workPageLabels.approach}</h2>
              <TextContent text={data.approach} />
            </section>
          )}

          {data.keyContributions.length > 0 && (
            <section aria-label="Key contributions">
              <h2>{workPageLabels.keyContributions}</h2>
              <ul>
                {data.keyContributions.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          {data.additionalSections?.map((section) => (
            <section key={section.title} aria-label={section.title}>
              <h2>{section.title}</h2>
              <TextContent text={section.body} />
            </section>
          ))}

          <section aria-label={workPageLabels.outcome}>
            <h2>{workPageLabels.outcome}</h2>
            <TextContent text={data.outcome} />
          </section>

          {(data.showAtAGlance || data.atAGlanceImages?.length) && (
            <section aria-label={workPageLabels.atAGlance}>
              <h2>{workPageLabels.atAGlance}</h2>
              {data.atAGlanceImages && <CaseStudyGallery images={data.atAGlanceImages} />}
            </section>
          )}

          {(data.learnings || data.learningPoints) && (
            <section aria-label={workPageLabels.learned}>
              <h2>{workPageLabels.learned}</h2>
              {data.learningPoints ? (
                <ul>
                  {data.learningPoints.map((point) => <li key={point}>{point}</li>)}
                </ul>
              ) : data.learnings ? <TextContent text={data.learnings} /> : null}
            </section>
          )}
        </>
      )}

      <footer>
        <a href="/contact">{workPageLabels.contactCta}</a>
        <a href="/work">{workPageLabels.back}</a>
      </footer>
    </>
  );
}
