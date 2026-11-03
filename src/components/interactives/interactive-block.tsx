"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Sparkles } from "lucide-react";
import type { BlockData } from "@/lib/blocks/schema";

type Props = BlockData<"interactive"> & {
  /** Studio previews a specific version or unsaved code instead of the current version. */
  src?: string;
  srcDoc?: string;
};

/**
 * Renders an `interactive` block: an animation from the Studio library, loaded
 * from /embed/interactives/<id> into a sandboxed iframe (opaque origin: it
 * can't reach the app's cookies, storage or DOM).
 *
 * `wide` / `full` break out of the text column, measured against the nearest
 * `@container` (the learner page's content area), so they never run under the sidebar.
 *
 * Messages (see the bridge in lib/interactives/document.ts):
 *   frame → page  { type: "dta:ready" }            page answers with { type: "dta:props", props }
 *   frame → page  { type: "dta:resize", height }   used when the block has no aspect/height
 */
const BREAKOUT: Record<Props["width"], string | null> = {
  prose: null,
  wide: "min(calc(100cqw - 2rem), 64rem)",
  full: "calc(100cqw - 2rem)",
};

export function InteractiveBlock(props: Props) {
  const breakout = BREAKOUT[props.width];
  const outer: CSSProperties | undefined = breakout ? { width: breakout, marginLeft: `calc((100% - ${breakout}) / 2)` } : undefined;
  const sized = Boolean(props.aspect || props.height);
  // An aspect-ratio frame keeps a usable minimum height on narrow screens.
  const frame: CSSProperties = { aspectRatio: props.aspect?.replace(/\s/g, ""), height: props.height, minHeight: props.aspect && !props.height ? "18rem" : undefined };

  return (
    <figure className="space-y-2" style={outer}>
      {props.title && (
        <p className="flex items-center gap-2 font-display font-bold">
          <Sparkles className="size-4" /> {props.title}
        </p>
      )}
      <div className="relative w-full overflow-hidden rounded-2xl border-4 border-ink bg-white shadow-brut-sm" style={frame}>
        <Frame
          src={props.srcDoc === undefined ? props.src ?? `/embed/interactives/${props.interactive_id}` : undefined}
          srcDoc={props.srcDoc}
          props={props.props}
          title={props.title}
          sized={sized}
        />
      </div>
      {props.caption && <figcaption className="text-center text-sm text-ink/60">{props.caption}</figcaption>}
    </figure>
  );
}

function Frame({ src, srcDoc, props, title, sized }: { src?: string; srcDoc?: string; props: Record<string, unknown>; title?: string; sized: boolean }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(360);
  const propsRef = useRef(props);

  useEffect(() => {
    propsRef.current = props;
    // Studio edits props live; push them to an already-running animation.
    ref.current?.contentWindow?.postMessage({ type: "dta:props", props }, "*");
  }, [props]);

  useEffect(() => {
    // The frame's origin is opaque ("null"), so messages are matched by source window.
    const onMessage = (e: MessageEvent) => {
      const win = ref.current?.contentWindow;
      if (!win || e.source !== win || typeof e.data !== "object" || !e.data) return;
      if (e.data.type === "dta:ready") win.postMessage({ type: "dta:props", props: propsRef.current }, "*");
      if (e.data.type === "dta:resize" && typeof e.data.height === "number") setHeight(Math.min(2000, Math.max(80, Math.ceil(e.data.height))));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <iframe
      ref={ref}
      src={src}
      srcDoc={srcDoc}
      title={title ?? "Interactive animation"}
      sandbox="allow-scripts allow-pointer-lock"
      allow="fullscreen"
      loading="lazy"
      className={sized ? "absolute inset-0 h-full w-full" : "block w-full"}
      style={sized ? undefined : { height }}
    />
  );
}
