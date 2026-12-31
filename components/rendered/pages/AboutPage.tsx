import { RenderedMain } from "@/components/rendered/RenderedMain";
import { Img } from "@/components/ui/Img";
import {
  aboutTitle,
  aboutParagraphs,
  aboutOutro,
  aboutFooterText,
  aboutCta,
} from "@/lib/aboutContent";
import { Content, Headline } from "@/components/rendered/Content";
import { aboutPortrait } from "@/lib/renderedChrome";

export function AboutPage() {
  return (
    <RenderedMain path="/rendered/about" page="about">
      <header className="r-page-head">
        <Headline k="about.title" fallback={aboutTitle} className="r-title" />
      </header>

      <figure className="r-portrait">
        <Img
          src={aboutPortrait.src}
          alt={aboutPortrait.alt}
          width={aboutPortrait.width}
          height={aboutPortrait.height}
          sizes="(max-width: 720px) 100vw, 720px"
          priority
          blurDataURL={aboutPortrait.blurDataURL}
        />
      </figure>

      <div className="r-prose r-about-text" data-tone="dark">
        {aboutParagraphs.map((p, i) => (
          <p key={i} style={{ whiteSpace: "pre-line" }}>
            <Content k={`about.paragraphs.${i}`} fallback={p} />
          </p>
        ))}
      </div>

      <p className="r-lede r-about-outro">
        <Content k="about.outro" fallback={aboutOutro} />
      </p>

      <footer className="r-end">
        <p className="r-sub">
          <Content k="about.footerText" fallback={aboutFooterText} />
        </p>
        <div className="r-btn-wrap">
          <a href="/rendered/contact" className="r-btn">
            <Content k="about.cta.label" fallback={aboutCta.label} />
          </a>
        </div>
      </footer>
    </RenderedMain>
  );
}
