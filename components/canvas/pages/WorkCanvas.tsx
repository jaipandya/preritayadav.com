import { createWorkListingLayout } from "@/lib/createWorkListingLayout";
import { SketchCanvas } from "../SketchCanvas";

export function WorkCanvas() {
  return <SketchCanvas path="/work" pageKey="work-listing-v6" onCreateLayout={createWorkListingLayout} />;
}
