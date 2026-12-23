import { createContactLayout } from "@/lib/createContactLayout";
import { SketchCanvas } from "../SketchCanvas";

export function ContactCanvas() {
  return <SketchCanvas path="/contact" pageKey="contact-v5" onCreateLayout={createContactLayout} />;
}
