"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

/**
 * The sandboxed iframe that runs an interactive animation (opaque origin: it
 * can't reach the app's cookies, storage or DOM). Shared by article blocks
 * (InteractiveBlock) and interactive-session scenes (SceneStage).
 *
 * Messages (see the bridge in lib/interactives/document.ts):
 *   frame → page  { type: "dta:ready" }            page answers with { type: "dta:props", props }
 *   frame → page  { type: "dta:resize", height }   used when the frame isn't sized by its container
 * Anything else from this frame's window goes to `onBridgeMessage` (sessions use it; articles don't).
 */
export interface InteractiveFrameHandle {
  post: (message: unknown) => void;
}

export interface InteractiveFrameProps {
  src?: string;
  srcDoc?: string;
  props: Record<string, unknown>;
  title?: string;
  /** true: fill the container (aspect/height set outside) · false: grow to the reported height. */
  sized: boolean;
  /** Called after props are sent in reply to dta:ready. */
  onReady?: (post: (message: unknown) => void) => void;
  onBridgeMessage?: (data: Record<string, unknown>) => void;
  minHeight?: number;
  className?: string;
}

export const InteractiveFrame = forwardRef<InteractiveFrameHandle, InteractiveFrameProps>(function InteractiveFrame(
  { src, srcDoc, props, title, sized, onReady, onBridgeMessage, minHeight = 80, className },
  handle,
) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(360);
  const propsRef = useRef(props);
  const callbacks = useRef({ onReady, onBridgeMessage });
  callbacks.current = { onReady, onBridgeMessage };

  useImperativeHandle(handle, () => ({ post: (message: unknown) => ref.current?.contentWindow?.postMessage(message, "*") }), []);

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
      if (e.data.type === "dta:ready") {
        win.postMessage({ type: "dta:props", props: propsRef.current }, "*");
        callbacks.current.onReady?.((m) => win.postMessage(m, "*"));
        return;
      }
      if (e.data.type === "dta:resize") {
        if (typeof e.data.height === "number") setHeight(Math.min(2000, Math.max(minHeight, Math.ceil(e.data.height))));
        return;
      }
      callbacks.current.onBridgeMessage?.(e.data as Record<string, unknown>);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [minHeight]);

  return (
    <iframe
      ref={ref}
      src={src}
      srcDoc={srcDoc}
      title={title ?? "Interactive animation"}
      sandbox="allow-scripts allow-pointer-lock"
      allow="fullscreen"
      loading="lazy"
      className={className ?? (sized ? "absolute inset-0 h-full w-full" : "block w-full")}
      style={sized ? undefined : { height }}
    />
  );
});
