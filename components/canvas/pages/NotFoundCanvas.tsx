import { createNotFoundLayout } from "@/lib/createNotFoundLayout";
import { SketchCanvas } from "../SketchCanvas";

export function NotFoundCanvas() {
  return <SketchCanvas path="/404" pageKey="not-found" onCreateLayout={createNotFoundLayout} />;
}
