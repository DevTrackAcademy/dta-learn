"use client";

import { useCallback, useImperativeHandle, useRef, type CSSProperties, type Ref } from "react";
import { InteractiveFrame, type InteractiveFrameHandle } from "@/components/interactives/interactive-frame";
import { parseFrameMessage, type FrameMessage, type InteractiveScene } from "@/lib/sessions/schema";

export interface SceneStageHandle {
  hint: (index: number, text: string) => void;
}

/**
 * The large, focused stage for a hands-on scene: the scene's animation in the
 * shared sandboxed frame, loaded with bridge v2 (?bridge=2). Every message from
 * the frame is validated (parseFrameMessage) before the player sees it.
 */
export function SceneStage({
  scene,
  savedState,
  hintsUsed,
  onMessage,
  handle,
  srcFor,
}: {
  scene: InteractiveScene;
  savedState: unknown;
  hintsUsed: number;
  onMessage: (m: FrameMessage) => void;
  handle?: Ref<SceneStageHandle>;
  srcFor?: (interactiveId: string) => string;
}) {
  const frame = useRef<InteractiveFrameHandle>(null);
  // The frame may (re)load at any time; always initialise it with the latest state.
  const init = useRef({ savedState, hintsUsed });
  init.current = { savedState, hintsUsed };

  useImperativeHandle(handle, () => ({ hint: (index, text) => frame.current?.post({ type: "dta:hint", index, text }) }), []);

  const onReady = useCallback((post: (m: unknown) => void) => {
    post({ type: "dta:session-init", state: init.current.savedState ?? null, hintsUsed: init.current.hintsUsed });
  }, []);

  const onBridgeMessage = useCallback(
    (data: Record<string, unknown>) => {
      const m = parseFrameMessage(data);
      if (m) onMessage(m);
    },
    [onMessage],
  );

  const sized = Boolean(scene.aspect || scene.height);
  const box: CSSProperties = sized
    ? { aspectRatio: scene.aspect?.replace(/\s/g, ""), height: scene.height, minHeight: scene.aspect && !scene.height ? "20rem" : undefined }
    : {};

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border-4 border-ink bg-white shadow-brut-sm" style={box}>
      {scene.interactive_id ? (
        <InteractiveFrame
          ref={frame}
          src={srcFor ? srcFor(scene.interactive_id) : `/embed/interactives/${scene.interactive_id}?bridge=2`}
          props={scene.props}
          title={scene.title ?? "Interactive scene"}
          sized={sized}
          minHeight={320}
          onReady={onReady}
          onBridgeMessage={onBridgeMessage}
        />
      ) : (
        <p className="grid min-h-80 place-items-center p-8 text-center text-sm text-ink/60">Pick an animation for this scene in Studio.</p>
      )}
    </div>
  );
}
