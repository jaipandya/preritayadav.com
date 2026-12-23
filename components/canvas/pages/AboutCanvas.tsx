import { createAboutLayout } from "@/lib/createAboutLayout";
import { SketchCanvas } from "../SketchCanvas";

export function AboutCanvas() {
  return <SketchCanvas path="/about" pageKey="about-v3" onCreateLayout={createAboutLayout} />;
}
