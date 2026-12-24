import {
  ShapeUtil,
  HTMLContainer,
  type Geometry2d,
  Rectangle2d,
  T,
  type CanvasShape,
  type RecordProps,
  type ResizeInfo,
  resizeBox,
} from "@/lib/canvas";
import { SCENES } from "@/lib/drawings";
import { Drawing } from "./Drawing";

type IllustrationShape = CanvasShape<"hand-drawn-illustration">;

export class HandDrawnIllustrationShapeUtil extends ShapeUtil<IllustrationShape> {
  static override type = "hand-drawn-illustration" as const;

  static override props: RecordProps<IllustrationShape> = {
    w: T.number,
    h: T.number,
    scene: T.string,
  };

  getDefaultProps(): IllustrationShape["props"] {
    return { w: 200, h: 160, scene: "bank" };
  }

  getGeometry(shape: IllustrationShape): Geometry2d {
    return new Rectangle2d({
      width: shape.props.w,
      height: shape.props.h,
      isFilled: true,
    });
  }

  override canResize() {
    return true;
  }

  override onResize(shape: IllustrationShape, info: ResizeInfo) {
    return resizeBox(shape, info);
  }

  component(shape: IllustrationShape) {
    const { w, h, scene } = shape.props;
    return (
      <HTMLContainer
        style={{
          width: w,
          height: h,
          position: "relative",
          pointerEvents: "none",
        }}
      >
        {/* Only the home page starts with one, at the top. */}
        <Drawing name={SCENES[scene] ?? "bank"} w={w} h={h} priority={scene === "girl-laptop"} />
      </HTMLContainer>
    );
  }

  indicator(shape: IllustrationShape) {
    return <rect width={shape.props.w} height={shape.props.h} />;
  }
}
