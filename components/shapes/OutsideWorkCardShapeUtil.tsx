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
import { isDrawing } from "@/lib/drawings";
import { Drawing } from "./Drawing";

type OutsideWorkCardShape = CanvasShape<"outside-work-card">;

/** Room for the drawing, on the right. */
const DRAWING = { w: 130, h: 112 };

function OutsideWorkCardComponent({ shape }: { shape: OutsideWorkCardShape }) {
  const { w, h, number, title, subtitle, description, illustration } = shape.props;

  return (
    <HTMLContainer
      style={{
        width: w,
        height: h,
        position: "relative",
        fontFamily: "'Loranthus', sans-serif",
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", gap: 12, height: "100%" }}>
        <div style={{ display: "flex", gap: 10, flex: 1, minWidth: 0 }}>
          <span
            style={{
              fontSize: 32,
              fontWeight: 300,
              opacity: 0.25,
              lineHeight: 1,
              flexShrink: 0,
              marginTop: 2,
            }}
          >
            {number}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 2, lineHeight: 1.3 }}>
              {title}
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.8, marginBottom: 6, lineHeight: 1.3 }}>
              {subtitle}
            </div>
            <div style={{ fontSize: 12, opacity: 0.55, lineHeight: 1.6 }}>
              {description}
            </div>
          </div>
        </div>
        {isDrawing(illustration) && (
          <div style={{ flexShrink: 0, display: "flex", alignItems: "center" }}>
            <Drawing name={illustration} {...DRAWING} />
          </div>
        )}
      </div>
    </HTMLContainer>
  );
}

export class OutsideWorkCardShapeUtil extends ShapeUtil<OutsideWorkCardShape> {
  static override type = "outside-work-card" as const;

  static override props: RecordProps<OutsideWorkCardShape> = {
    w: T.number,
    h: T.number,
    number: T.string,
    title: T.string,
    subtitle: T.string,
    description: T.string,
    illustration: T.string,
  };

  getDefaultProps(): OutsideWorkCardShape["props"] {
    return {
      w: 520,
      h: 160,
      number: "1",
      title: "Activity",
      subtitle: "Subtitle",
      description: "Description text.",
      illustration: "mentoring",
    };
  }

  getGeometry(shape: OutsideWorkCardShape): Geometry2d {
    return new Rectangle2d({
      width: shape.props.w,
      height: shape.props.h,
      isFilled: true,
    });
  }

  override canResize() {
    return true;
  }

  override onResize(shape: OutsideWorkCardShape, info: ResizeInfo) {
    return resizeBox(shape, info);
  }

  component(shape: OutsideWorkCardShape) {
    return <OutsideWorkCardComponent shape={shape} />;
  }

  indicator(shape: OutsideWorkCardShape) {
    return <rect width={shape.props.w} height={shape.props.h} />;
  }
}
