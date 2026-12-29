import { createLandingLayout } from "@/lib/createLandingLayout";
import { SketchCanvas } from "../SketchCanvas";

export function HomeCanvas() {
  return <SketchCanvas path="/" pageKey="landing-v10" onCreateLayout={createLandingLayout} />;
}
