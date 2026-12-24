import { useEffect, useLayoutEffect, useRef } from "react";

/** Calls `draw` with the element before every frame, for things that move all the time. React does not re-render. */
export function useFrame<T extends HTMLElement>(draw: (element: T) => void) {
  const ref = useRef<T>(null);
  const drawRef = useRef(draw);
  useLayoutEffect(() => {
    drawRef.current = draw;
    if (ref.current) draw(ref.current);
  });
  useEffect(() => {
    let frame = 0;
    const loop = () => {
      if (ref.current) drawRef.current(ref.current);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);
  return ref;
}
