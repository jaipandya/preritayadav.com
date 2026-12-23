import { RenderedMain } from "@/components/rendered/RenderedMain";
import { Img } from "@/components/ui/Img";
import {
  aboutTitle,
  aboutParagraphs,
  aboutOutro,
  aboutFooterText,
  aboutCta,
} from "@/lib/aboutContent";
import { Content } from "@/components/rendered/Content";
import { aboutPortrait } from "@/lib/renderedChrome";

export function AboutPage() {
  return (
    <RenderedMain path="/rendered/about">
      <header>
        <h1 className="r-title">
          <Content k="about.title" fallback={aboutTitle} />
        </h1>
      </header>

      <figure className="r-portrait">
        <Img
          src={aboutPortrait.src}
          alt={aboutPortrait.alt}
          width={aboutPortrait.width}
          height={aboutPortrait.height}
          sizes="(max-width: 540px) calc(100vw - 48px), 516px"
          priority
          blurDataURL={aboutPortrait.blurDataURL}
        />
      </figure>

      <div className="r-prose" data-tone="dark" style={{ marginTop: 40 }}>
        {aboutParagraphs.map((p, i) => (
          <p key={i} style={{ whiteSpace: "pre-line" }}>
            <Content k={`about.paragraphs.${i}`} fallback={p} />
          </p>
        ))}
      </div>

      <p className="r-lede" style={{ marginTop: 40 }}>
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
