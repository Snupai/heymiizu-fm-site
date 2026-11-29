"use client";

import { useLenis } from "lenis/react";
import { useContext, useEffect, useRef, type RefObject } from "react";

import { SceneInputFilter } from "./SmoothScroll";
import { sceneProgress, sceneScrollY } from "./scene-scroll";
import {
  getServicePlayback,
  SCROLL_SERVICES_FULL,
  SERVICES_ARRIVAL_HOLD_MS,
  SERVICES_GESTURE_GAP_MS,
} from "./scroll-timeline";

const forwardKeys = new Set(["ArrowDown", "PageDown", " ", "End"]);
const backwardKeys = new Set(["ArrowUp", "PageUp", "Home"]);

export function useServiceTransition(
  sceneRef: RefObject<HTMLElement | null>,
  introActive: boolean,
) {
  const lenis = useLenis();
  const registerFilter = useContext(SceneInputFilter);
  const queued = useRef(false);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !lenis || !registerFilter) return;

    const root = document.documentElement;
    const playing = () =>
      lenis.isLocked && lenis.userData.servicePlayback === true;
    const progress = () => sceneProgress(scene, lenis.scroll);
    const atCards = () => progress() >= SCROLL_SERVICES_FULL - 0.001;
    // From the footer the cards first fill the viewport at the end of the sticky scene.
    const returnStop = () => Math.round(sceneScrollY(scene, 1));
    let returningFromFooter = false;
    let holdDirection: "up" | "down" = "down";
    let arrived = atCards();
    let holdUntil = arrived ? performance.now() + SERVICES_ARRIVAL_HOLD_MS : 0;
    const holdCards = (direction: "up" | "down") => {
      holdDirection = direction;
      holdUntil = performance.now() + SERVICES_ARRIVAL_HOLD_MS;
    };
    const unsubscribe = lenis.on("scroll", () => {
      if (!playing()) root.removeAttribute("data-service-playback");
      const ready = atCards();
      if (ready && !arrived) holdCards("down");
      arrived = ready;
      if (lenis.userData.skipPauses || lenis.isScrolling === "native")
        returningFromFooter = false;
      if (returningFromFooter && lenis.scroll <= returnStop() + 0.5) {
        // Clear intent before scrollTo emits again. Its immediate mode also
        // discards the remaining wheel/touch target from the incoming flick.
        returningFromFooter = false;
        lenis.scrollTo(returnStop(), {
          immediate: true,
          userData: { skipPauses: true },
        });
        holdCards("up");
      }
    });

    function play() {
      if (!lenis || !scene) return;
      const { duration, easing } = getServicePlayback(progress());
      lenis.scrollTo(sceneScrollY(scene, SCROLL_SERVICES_FULL), {
        duration,
        easing,
        lock: true,
        userData: { servicePlayback: true, skipPauses: true },
        onStart: () => root.setAttribute("data-service-playback", ""),
        onComplete: () => {
          root.removeAttribute("data-service-playback");
          // On rotation or resize, the sticky scene has a new scroll distance.
          const landing = sceneScrollY(scene, SCROLL_SERVICES_FULL);
          if (Math.abs(lenis.scroll - landing) > 1) {
            lenis.scrollTo(landing, {
              immediate: true,
              userData: { skipPauses: true },
            });
          }
          holdCards("down");
        },
      });
    }

    // The intro can unlock input a little before the card finishes settling.
    if (!introActive && queued.current) {
      queued.current = false;
      play();
    }

    function consume(forward: boolean) {
      if (!lenis || !scene) return false;
      if (document.documentElement.dataset.introLock !== undefined)
        return false;
      if (playing()) return true;
      if (lenis.isStopped || lenis.isLocked) return false;

      const now = performance.now();
      const direction = forward ? "down" : "up";
      if (atCards()) {
        if (
          direction === holdDirection &&
          now < holdUntil &&
          lenis.scroll <= returnStop() + 0.5
        ) {
          // Trackpad and touch inertia can outlast the initial landing pause.
          holdUntil = Math.max(holdUntil, now + SERVICES_GESTURE_GAP_MS);
          return true;
        }
        if (!forward && lenis.scroll > returnStop() + 0.5)
          returningFromFooter = true;
        return false;
      }
      if (!forward) return false;
      if (introActive) queued.current = true;
      else play();
      return true;
    }

    const unregister = registerFilter((data) => {
      const { deltaX, deltaY, event } = data;
      if (event.ctrlKey || ("touches" in event && event.touches.length > 1))
        return true;
      if (event.type === "touchstart" && holdDirection === "up") holdUntil = 0;
      if (!deltaY || (deltaY > 0 && Math.abs(deltaX) > deltaY)) return true;
      if (!consume(deltaY > 0)) return true;
      if (event.cancelable) event.preventDefault();
      return false;
    });

    function onKey(event: KeyboardEvent) {
      // A link activation or native navigation shortcut supersedes a scroll.
      returningFromFooter = false;
      if (event.defaultPrevented) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest("input, textarea, select") ||
          (event.key === " " && target.closest("button, a")))
      )
        return;
      if (!forwardKeys.has(event.key) && !backwardKeys.has(event.key)) return;
      if (playing()) {
        event.preventDefault();
        return;
      }
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.key === "Home"
      )
        return;
      const forward =
        forwardKeys.has(event.key) && !(event.key === " " && event.shiftKey);
      if (consume(forward)) {
        event.preventDefault();
      } else if (returningFromFooter && lenis) {
        // An in-flight native PageUp can keep scrolling after a Lenis stop.
        // Give that step to Lenis so its target ends at or below the cards.
        event.preventDefault();
        const step = event.key === "ArrowUp" ? 40 : window.innerHeight * 0.9;
        lenis.scrollTo(Math.max(returnStop(), lenis.targetScroll - step), {
          programmatic: false,
        });
      }
    }
    function onPointerDown(event: PointerEvent) {
      returningFromFooter = false;
      if (event.button !== 1 || !playing()) return;
      event.preventDefault();
      event.stopPropagation();
    }
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKey);
    return () => {
      unsubscribe();
      root.removeAttribute("data-service-playback");
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKey);
      unregister();
      if (lenis.userData.servicePlayback && lenis.isLocked) {
        lenis.stop();
        lenis.start();
      }
    };
  }, [registerFilter, introActive, lenis, sceneRef]);
}
