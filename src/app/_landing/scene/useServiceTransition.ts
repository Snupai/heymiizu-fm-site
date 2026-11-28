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
    let arrived = atCards();
    let holdUntil = arrived ? performance.now() + SERVICES_ARRIVAL_HOLD_MS : 0;
    const unsubscribe = lenis.on("scroll", () => {
      if (!playing()) root.removeAttribute("data-service-playback");
      const ready = atCards();
      if (ready && !arrived)
        holdUntil = performance.now() + SERVICES_ARRIVAL_HOLD_MS;
      arrived = ready;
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
          holdUntil = performance.now() + SERVICES_ARRIVAL_HOLD_MS;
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
      if (lenis.isStopped || lenis.isLocked || !forward) return false;

      const now = performance.now();
      if (atCards()) {
        if (now >= holdUntil || lenis.scroll >= sceneScrollY(scene, 1))
          return false;
        // Trackpad and touch inertia can outlast the initial landing pause.
        holdUntil = Math.max(holdUntil, now + SERVICES_GESTURE_GAP_MS);
        return true;
      }
      if (introActive) queued.current = true;
      else play();
      return true;
    }

    const unregister = registerFilter((data) => {
      const { deltaX, deltaY, event } = data;
      if (event.ctrlKey || ("touches" in event && event.touches.length > 1))
        return true;
      if (!deltaY || Math.abs(deltaX) > Math.abs(deltaY)) return true;
      if (!consume(deltaY > 0)) return true;
      if (event.cancelable) event.preventDefault();
      return false;
    });

    function onKey(event: KeyboardEvent) {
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
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const forward =
        forwardKeys.has(event.key) && !(event.key === " " && event.shiftKey);
      if (consume(forward)) event.preventDefault();
    }
    function onPointerDown(event: PointerEvent) {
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
