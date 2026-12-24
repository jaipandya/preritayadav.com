import { Img } from "@/components/ui/Img";
import { drawingSrc } from "@/lib/drawings";

/** Prerita, looking at you, in pencil. The button around it says who it is. */
export function Face() {
  return <Img src={drawingSrc("face")} alt="" width={40} height={40} sizes="50px" priority />;
}
