import { createUiComponentsLayout } from "@/lib/createUiComponentsLayout";
import { SketchCanvas } from "../SketchCanvas";

export function UiComponentsCanvas() {
  return <SketchCanvas path="/meta/ui-components" pageKey="ui-components" onCreateLayout={createUiComponentsLayout} />;
}
