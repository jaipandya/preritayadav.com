import { Img } from "@/components/ui/Img";
import { aboutPortrait, deskCutout } from "@/lib/renderedChrome";

/**
 * Prerita beside her name on the home page. A style shows one of the two, the quiet one neither: the painting from the
 * about page, or the pencil drawing from the sketch with paper inside its lines. A picture that is not shown is not
 * downloaded (they are lazy). Decorative: the heading beside it says who this is.
 */
export function HeroArt() {
  return (
    <div className="r-hero-art" aria-hidden="true">
      <Img className="r-art-painting" src={aboutPortrait.src} alt="" width={aboutPortrait.width} height={aboutPortrait.height} sizes="auto, (max-width: 720px) 100vw, 640px" />
      <Img className="r-art-drawing" src={deskCutout.src} alt="" width={deskCutout.width} height={deskCutout.height} sizes="auto, (max-width: 720px) 100vw, 900px" />
    </div>
  );
}
