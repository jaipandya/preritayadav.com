import { createBlogLayout } from "@/lib/createBlogLayout";
import { SketchCanvas } from "../SketchCanvas";

export function BlogCanvas({ slug }: { slug: string }) {
  return <SketchCanvas path={`/blog/${slug}`} pageKey={`blog-${slug}`} onCreateLayout={(editor) => createBlogLayout(editor, slug)} />;
}
