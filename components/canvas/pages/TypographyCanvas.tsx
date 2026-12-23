import { createTypographyLayout } from "@/lib/createTypographyLayout";
import { SketchCanvas } from "../SketchCanvas";

export function TypographyCanvas() {
  return <SketchCanvas path="/meta/typography" pageKey="typography" onCreateLayout={createTypographyLayout} />;
}
