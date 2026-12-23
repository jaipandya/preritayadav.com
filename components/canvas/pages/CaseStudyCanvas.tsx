import { createWorkDetailLayout } from "@/lib/createWorkDetailLayout";
import { getWorkBySlug } from "@/lib/workData";
import { SketchCanvas } from "../SketchCanvas";

export function CaseStudyCanvas({ slug }: { slug: string }) {
  const version = getWorkBySlug(slug)?.layoutVersion;
  return (
    <SketchCanvas
      path={`/work/${slug}`}
      pageKey={`work-${slug}${version ? `-v${version}` : ""}`}
      onCreateLayout={(editor) => createWorkDetailLayout(editor, slug)}
    />
  );
}
