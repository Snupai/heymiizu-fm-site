"use client";

import { useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { useLenis } from "lenis/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { sceneProgress } from "./scene-scroll";
import {
  getIntroPanelRest,
  getServiceHandoffProgress,
  SCROLL_SERVICES_FULL,
  SCROLL_HERO_FADE_END,
  SCROLL_PANEL_EXPANDED,
  SCROLL_PANEL_HOLD,
  SCROLL_SURFACE_INSET_MID,
  SCROLL_WORK_PAUSE,
  SCROLL_WORK_UP_PAUSE,
  SCROLL_WORK_RESET,
  SCROLL_WORK_REVEAL,
  SHOWREEL_RADIUS_REM,
  type IntroLayout,
  type ScrollPauseStop,
} from "./scroll-timeline";

type WorkSequencePhase = "idle" | "in" | "out";
type ScrollDir = "up" | "down";

export function useHeroWorkTimeline(layout: IntroLayout) {
  const rest = getIntroPanelRest(layout);
  const sceneRef = useRef<HTMLDivElement>(null);
  const workSequencePhase = useRef<WorkSequencePhase>("idle");
  const lastWorkProgress = useRef(0);
  const lastScrollDir = useRef<ScrollDir>("down");
  const [workSequenceStarted, setWorkSequenceStarted] = useState(false);
  const lenis = useLenis();

  const { scrollYProgress } = useScroll({
    target: sceneRef,
    offset: ["start start", "end end"],
  });

  const reverseWorkSequence = useCallback(() => {
    if (workSequencePhase.current !== "in") return;
    workSequencePhase.current = "out";
    setWorkSequenceStarted(false);
  }, []);

  const playWorkSequence = useCallback(() => {
    workSequencePhase.current = "in";
    setWorkSequenceStarted(true);
  }, []);

  const handlePauseStop = useCallback(
    (stop: ScrollPauseStop) => {
      switch (stop.dir) {
        case "down":
          if (stop.at === SCROLL_WORK_PAUSE) playWorkSequence();
          return;
        case "up":
          if (stop.at === SCROLL_WORK_UP_PAUSE) reverseWorkSequence();
          return;
        default: {
          const exhaustive: never = stop;
          return exhaustive;
        }
      }
    },
    [playWorkSequence, reverseWorkSequence],
  );

  useLenis((instance) => {
    const scene = sceneRef.current;
    if (!scene) return;

    const progress = sceneProgress(scene, instance.scroll);
    const last = lastWorkProgress.current;

    if (progress < last - 1e-6) lastScrollDir.current = "up";
    else if (progress > last + 1e-6) lastScrollDir.current = "down";

    lastWorkProgress.current = progress;

    const phase = workSequencePhase.current;
    const goingDown = lastScrollDir.current === "down";

    if (phase === "idle" && goingDown && progress >= SCROLL_WORK_REVEAL) {
      playWorkSequence();
      return;
    }

    if (phase === "in" && progress < SCROLL_WORK_RESET) {
      reverseWorkSequence();
      return;
    }

    if (phase === "out" && progress < SCROLL_WORK_RESET) {
      workSequencePhase.current = "idle";
      return;
    }

    if (phase === "out" && goingDown && progress >= SCROLL_WORK_REVEAL) {
      playWorkSequence();
    }
  });

  const panelX = useTransform(
    scrollYProgress,
    [0, SCROLL_PANEL_HOLD, SCROLL_PANEL_EXPANDED, 1],
    [rest.x, rest.x, "0vw", "0vw"],
  );
  const panelY = useTransform(
    scrollYProgress,
    [0, SCROLL_PANEL_HOLD, SCROLL_PANEL_EXPANDED, 1],
    [rest.y, rest.y, "0svh", "0svh"],
  );
  const panelScaleX = useTransform(
    scrollYProgress,
    [0, SCROLL_PANEL_HOLD, SCROLL_PANEL_EXPANDED, 1],
    [rest.scaleX, rest.scaleX, 1, 1],
  );
  const panelScaleY = useTransform(
    scrollYProgress,
    [0, SCROLL_PANEL_HOLD, SCROLL_PANEL_EXPANDED, 1],
    [rest.scaleY, rest.scaleY, 1, 1],
  );
  const cardScaleX = useTransform(panelScaleX, (value) => 1 / value);
  const cardScaleY = useTransform(panelScaleY, (value) => 1 / value);
  const surfaceInset = useTransform(
    scrollYProgress,
    [0, SCROLL_SURFACE_INSET_MID, SCROLL_PANEL_EXPANDED],
    ["0rem", "0rem", `-${SHOWREEL_RADIUS_REM}rem`],
  );
  const panelRadius = useTransform(() => {
    const scaleX = Math.max(panelScaleX.get(), 0.001);
    const scaleY = Math.max(panelScaleY.get(), 0.001);
    return `${SHOWREEL_RADIUS_REM / scaleX}rem / ${SHOWREEL_RADIUS_REM / scaleY}rem`;
  });
  const heroOpacity = useTransform(
    scrollYProgress,
    [0, SCROLL_PANEL_HOLD, SCROLL_HERO_FADE_END],
    [1, 1, 0],
  );
  const heroExitY = useTransform(
    scrollYProgress,
    [0, SCROLL_PANEL_HOLD, SCROLL_PANEL_EXPANDED],
    ["0%", "0%", "-100%"],
  );
  const handoff = useTransform(scrollYProgress, getServiceHandoffProgress);
  const workExitX = useTransform(handoff, [0, 1], ["0vw", "100vw"]);
  const workExitOpacity = useTransform(handoff, [0, 0.14], [1, 0]);
  const serviceTrackX = useTransform(handoff, [0, 1], ["-100%", "0%"]);
  const cardGap = useTransform(
    handoff,
    [0, 0.48, 0.88, 1],
    ["0vw", "7vw", "2vw", "0vw"],
  );
  const cardShade = useTransform(
    handoff,
    [0, 0.55, 0.84, 1],
    [0.46, 0.36, 0.04, 0.46],
  );
  const [servicesReady, setServicesReady] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    setServicesReady(progress >= SCROLL_SERVICES_FULL - 0.001);
    setHeaderVisible(progress < SCROLL_HERO_FADE_END);
  });

  const focusServices = useRef(false);
  useEffect(() => {
    if (!servicesReady || !focusServices.current) return;
    focusServices.current = false;
    sceneRef.current
      ?.querySelector<HTMLElement>("#services button:enabled")
      ?.focus({ preventScroll: true });
  }, [servicesReady]);

  const scrollToProgress = (progress: number, immediate = false) => {
    const scene = sceneRef.current;
    if (!scene) return;

    const travel = Math.max(0, scene.offsetHeight - window.innerHeight);
    const top = scene.offsetTop + travel * progress;

    if (lenis) {
      lenis.scrollTo(top, {
        immediate:
          immediate ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        userData: { skipPauses: true },
      });
      return;
    }

    window.scrollTo({
      top,
      behavior: immediate ? "instant" : "smooth",
    });
  };

  const openWork = () => {
    scrollToProgress(SCROLL_WORK_REVEAL + 0.01);
  };

  const openContact = (fromKeyboard: boolean) => {
    focusServices.current = fromKeyboard;
    scrollToProgress(SCROLL_SERVICES_FULL + 0.01, fromKeyboard);
  };

  return {
    cardScaleX,
    cardScaleY,
    headerVisible,
    serviceTrackX,
    cardGap,
    cardShade,
    servicesReady,
    heroExitY,
    heroOpacity,
    openContact,
    openWork,
    panelRadius,
    panelScaleX,
    panelScaleY,
    panelX,
    panelY,
    sceneRef,
    scrollYProgress,
    surfaceInset,
    handlePauseStop,
    workExitOpacity,
    workExitX,
    workSequenceStarted,
  };
}
