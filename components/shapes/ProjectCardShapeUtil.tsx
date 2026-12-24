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
  useIsEditing,
  useEditor,
} from "@/lib/canvas";
import { wobblyCircle, wobblyLine, wobblyRect } from "@/lib/variationSeed";
import { useCallback, useRef } from "react";
import { isNavigable } from "@/lib/canvasMeta";
import { useFocusOnEdit } from "@/lib/useShapeInteraction";
import { colors } from "@/lib/colors";
import { isDrawing } from "@/lib/drawings";
import { Drawing } from "./Drawing";

type ProjectCardShape = CanvasShape<"project-card">;

/** Stands in for a picture on a card that has no drawing. */
function Placeholder({ id, size }: { id: string; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" stroke={colors.ink} strokeWidth={1.3} style={{ display: "block" }}>
      <path d={wobblyCircle(id, 40, 40, 28, 2)} />
      <path d={wobblyLine(`${id}-x1`, 24, 24, 56, 56, 2)} />
      <path d={wobblyLine(`${id}-x2`, 56, 24, 24, 56, 2)} />
    </svg>
  );
}

function ProjectCardComponent({ shape }: { shape: ProjectCardShape }) {
  const { w, h, number, title, description, mediaType } = shape.props;
  const id = shape.id;
  const borderPath = wobblyRect(id, w, h, 2);
  // On the right of the text, and in step with the card when somebody resizes it.
  const drawing = { w: Math.min(w * 0.32, 220), h: Math.max(h - 24, 0) };
  const isEditing = useIsEditing(id);
  const editor = useEditor();
  const hasLink = isNavigable(shape);
  const titleRef = useRef<HTMLInputElement>(null);

  useFocusOnEdit(isEditing, titleRef);

  const handleTitleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      editor.updateShape({ id, type: "project-card", props: { title: e.target.value } });
    },
    [editor, id]
  );

  const handleDescChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      editor.updateShape({ id, type: "project-card", props: { description: e.target.value } });
    },
    [editor, id]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") editor.setEditingShape(null);
      e.stopPropagation();
    },
    [editor]
  );

  return (
    <HTMLContainer
      style={{
        width: w,
        height: h,
        position: "relative",
        fontFamily: "'Loranthus', sans-serif",
        pointerEvents: "all",
        cursor: hasLink ? "pointer" : undefined,
      }}
    >
      <svg width={w} height={h} style={{ position: "absolute", top: 0, left: 0 }}>
        <path d={borderPath} fill="none" stroke={colors.ink} strokeWidth={1.5} />
      </svg>
      {/* Long text is cut here and not on the card, which would cut its wobbly border too. */}
      <div style={{ height: "100%", padding: "0 20px", position: "relative", zIndex: 1, overflow: "hidden", display: "flex", gap: 20 }}>
        <div style={{ flex: 1, minWidth: 0, padding: "16px 0" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 4 }}>
          <span style={{ fontSize: 14, opacity: 0.5 }}>{number}</span>
          {isEditing ? (
            <input
              ref={titleRef}
              value={title}
              onChange={handleTitleChange}
              onKeyDown={handleKeyDown}
              onPointerDown={(e) => e.stopPropagation()}
              style={{
                fontSize: 18,
                fontFamily: "'Loranthus', sans-serif",
                border: "none",
                outline: `1px dashed ${colors.editing}`,
                background: "rgba(255,255,200,0.15)",
                flex: 1,
                padding: "1px 4px",
                color: colors.ink,
              }}
            />
          ) : (
            <span style={{ fontSize: 18 }}>{title}</span>
          )}
        </div>
        {isEditing ? (
          <textarea
            value={description}
            onChange={handleDescChange}
            onKeyDown={handleKeyDown}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              fontSize: 13,
              fontFamily: "'Loranthus', sans-serif",
              border: "none",
              outline: `1px dashed ${colors.editing}`,
              background: "rgba(255,255,200,0.15)",
              width: "100%",
              resize: "none",
              padding: "2px 4px",
              margin: "4px 0 12px 0",
              color: colors.ink,
              opacity: 0.8,
            }}
            rows={3}
          />
        ) : (
          <p style={{ fontSize: 13, opacity: 0.6, margin: "4px 0 12px 0" }}>
            {description}
          </p>
        )}
        </div>
        <div style={{ flexShrink: 0, alignSelf: "center" }}>
          {isDrawing(mediaType) ? <Drawing name={mediaType} w={drawing.w} h={drawing.h} /> : <Placeholder id={id} size={Math.min(80, drawing.w, drawing.h)} />}
        </div>
      </div>
    </HTMLContainer>
  );
}

export class ProjectCardShapeUtil extends ShapeUtil<ProjectCardShape> {
  static override type = "project-card" as const;

  static override props: RecordProps<ProjectCardShape> = {
    w: T.number,
    h: T.number,
    number: T.string,
    title: T.string,
    description: T.string,
    mediaType: T.string,
  };

  getDefaultProps(): ProjectCardShape["props"] {
    return {
      w: 540,
      h: 220,
      number: "01",
      title: "Project Name",
      description: "A brief description of the project and its goals.",
      mediaType: "image",
    };
  }

  getGeometry(shape: ProjectCardShape): Geometry2d {
    return new Rectangle2d({
      width: shape.props.w,
      height: shape.props.h,
      isFilled: true,
    });
  }

  override canResize() {
    return true;
  }

  override canEdit() {
    return true;
  }

  override onResize(shape: ProjectCardShape, info: ResizeInfo) {
    return resizeBox(shape, info);
  }

  component(shape: ProjectCardShape) {
    return <ProjectCardComponent shape={shape} />;
  }

  indicator(shape: ProjectCardShape) {
    return <rect width={shape.props.w} height={shape.props.h} />;
  }
}
