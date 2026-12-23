import type { Editor } from "@/lib/canvas";
import { BuildButton } from "@/components/build/BuildButton";
import { Island } from "@/components/ui/Island";
import { ErrorScreen } from "./ErrorScreen";
import { WipCanvas } from "./WipCanvas";

/** The canvas of a sketch page, with the browser frame around it. Each page has its own in ./pages. */
export function SketchCanvas({
  path,
  pageKey,
  onCreateLayout,
}: {
  path: string;
  /** Names the saved canvas. Bump its `-vN` when the layout changes. */
  pageKey: string;
  onCreateLayout: (editor: Editor) => void;
}) {
  return (
    <Island path={path} fallback={(retry) => <ErrorScreen onRetry={retry} />}>
      <WipCanvas pageKey={pageKey} onCreateLayout={onCreateLayout} />
      <BuildButton className="hidden md:inline-flex" />
    </Island>
  );
}
