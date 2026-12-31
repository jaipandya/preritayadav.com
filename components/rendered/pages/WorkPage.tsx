import { RenderedMain } from "@/components/rendered/RenderedMain";
import {
  workTitle,
  workSubtitle,
  archiveTitle,
  archiveSubtitle,
  workListingBackLabel,
  workListingCtaLabel,
} from "@/lib/workListingContent";
import { itemIds } from "@/lib/contentOverrides";
import { getMainWork, getArchivedWork, type WorkItem } from "@/lib/workData";
import { Content, CardTitle, ContentItem, Headline } from "@/components/rendered/Content";
import { WorkPreview } from "@/components/rendered/WorkPreview";
import { Mark } from "@/components/rendered/Mark";
import { BackLink } from "@/components/rendered/BackLink";

function WorkRow({ item }: { item: WorkItem }) {
  return (
    <ContentItem id={itemIds.listingRow(item.slug)}>
      <div className="r-card" data-project={item.slug}>
        <a href={`/rendered/work/${item.slug}`} className="r-row">
          <span className="r-row-lead">
            <Mark slug={item.slug} company={item.company} />
            <span className="r-row-main">
              <CardTitle slug={item.slug} company={item.company} title={item.title} />
              <span className="r-row-desc">
                <Content k={`work.${item.slug}.tagline`} fallback={item.tagline} />
              </span>
            </span>
          </span>
        </a>
        <WorkPreview item={item} />
      </div>
    </ContentItem>
  );
}

export function WorkPage() {
  const main = getMainWork();
  const archived = getArchivedWork();

  return (
    <RenderedMain path="/rendered/work" page="work">
      <BackLink href="/rendered">
        <Content k="workListing.backLabel" fallback={workListingBackLabel} />
      </BackLink>

      <header className="r-hero r-page-head">
        <Headline k="workListing.title" fallback={workTitle} className="r-title" />
        <p className="r-sub">
          <Content k="workListing.subtitle" fallback={workSubtitle} />
        </p>
      </header>

      <section className="r-section r-section-first r-work" aria-label={workTitle}>
        <div className="r-rows">
          {main.map((item) => (
            <WorkRow key={item.slug} item={item} />
          ))}
        </div>
      </section>

      <section className="r-section r-archive" aria-labelledby="archive-heading">
        <h2 className="r-label" id="archive-heading">
          <Content k="workListing.archiveTitle" fallback={archiveTitle} />
        </h2>
        <p className="r-sub">
          <Content k="workListing.archiveSubtitle" fallback={archiveSubtitle} />
        </p>
        <div className="r-rows">
          {archived.map((item) => (
            <WorkRow key={item.slug} item={item} />
          ))}
        </div>
      </section>

      <div className="r-end">
        <div className="r-btn-wrap">
          <a href="/rendered/contact" className="r-btn">
            <Content k="workListing.ctaLabel" fallback={workListingCtaLabel} />
          </a>
        </div>
      </div>
    </RenderedMain>
  );
}
