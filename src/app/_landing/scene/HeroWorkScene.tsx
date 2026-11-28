"use client";

import {
  animate,
  type MotionStyle,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLenis } from "lenis/react";

import { ServiceOnboarding } from "../ServiceOnboarding";
import {
  getIntroCardSlideTransition,
  getIntroHeaderSlideDurationS,
  SCROLL_WORK_REVEAL,
  SCROLL_SERVICES_FULL,
  getIntroPanelRest,
  getWorkShadeEntryX,
  INTRO_SLIDE_EASE,
  SCROLL_WORK_EXIT_START,
  WORK_SEQUENCE_DURATION_S,
  type IntroLayout,
} from "./scroll-timeline";
import styles from "../../miizu-landing.module.css";
import { useHeroWorkTimeline } from "./useHeroWorkTimeline";
import { useIntroSequence } from "./useIntroSequence";
import { useServiceTransition } from "./useServiceTransition";
import { useSmoothScroll } from "./useSmoothScroll";
import { WorkLines } from "./WorkLines";

export function HeroWorkScene({ layout }: { layout: IntroLayout }) {
  const reduceMotion = useReducedMotion();
  const lenis = useLenis();
  const [visit, setVisit] = useState(0);

  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: "instant" });
  }, []);

  const finishOnboarding = () => {
    const footer = document.getElementById("footer");
    if (!footer) return;
    footer.focus({ preventScroll: true });
    const resetSelection = () => setVisit((previous) => previous + 1);
    if (lenis) {
      lenis.scrollTo(footer, {
        immediate: reduceMotion === true,
        lock: true,
        force: true,
        userData: { skipPauses: true },
        onComplete: resetSelection,
      });
    } else {
      footer.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth" });
      resetSelection();
    }
  };

  const isCompact = layout === "compact";
  const {
    handleIntroCardSlideComplete,
    handleIntroVideoEnded,
    handleIntroVideoError,
    introActive,
    introPhase,
    introScrollLocked,
    introVideoRef,
    showreelVideoRef,
  } = useIntroSequence(reduceMotion, isCompact);
  const {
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
  } = useHeroWorkTimeline(layout);

  useSmoothScroll(reduceMotion !== true, sceneRef, handlePauseStop);

  useServiceTransition(sceneRef, introActive);

  const panelRest = getIntroPanelRest(layout);
  const introPanelOffscreen = {
    x: "100vw",
    y: panelRest.y,
    scaleX: panelRest.scaleX,
    scaleY: panelRest.scaleY,
  };
  const introPanelResting = {
    x: panelRest.x,
    y: panelRest.y,
    scaleX: panelRest.scaleX,
    scaleY: panelRest.scaleY,
  };
  const scrollHintOpacity = introActive ? 0 : heroOpacity;
  const workSequenceTime = useMotionValue(0);
  const workShadeEntryX = useTransform(workSequenceTime, getWorkShadeEntryX);

  useEffect(() => {
    const target = workSequenceStarted ? WORK_SEQUENCE_DURATION_S : 0;

    if (reduceMotion) {
      workSequenceTime.jump(target);
      return;
    }

    if (
      workSequenceStarted &&
      scrollYProgress.get() >= SCROLL_WORK_EXIT_START
    ) {
      workSequenceTime.jump(WORK_SEQUENCE_DURATION_S);
      return;
    }

    const current = workSequenceTime.get();
    const delta = Math.abs(target - current);
    if (delta < 0.001) {
      workSequenceTime.jump(target);
      return;
    }

    const controls = animate(workSequenceTime, target, {
      duration: delta,
      ease: "linear",
    });

    if (!workSequenceStarted) {
      return () => {
        controls.stop();
      };
    }

    const unsub = scrollYProgress.on("change", (progress) => {
      if (progress < SCROLL_WORK_EXIT_START) return;

      controls.stop();
      workSequenceTime.jump(WORK_SEQUENCE_DURATION_S);
      unsub();
    });

    return () => {
      controls.stop();
      unsub();
    };
  }, [reduceMotion, scrollYProgress, workSequenceStarted, workSequenceTime]);

  return (
    <div
      className={styles.heroWorkScene}
      data-intro-lock={introScrollLocked ? "" : undefined}
      data-intro-phase={introActive ? introPhase : undefined}
      id="hero"
      ref={sceneRef}
    >
      <span
        id="work"
        className={styles.sceneAnchor}
        style={{ top: `calc((100% - 100svh) * ${SCROLL_WORK_REVEAL + 0.01})` }}
      />
      <span
        id="contact"
        className={styles.sceneAnchor}
        style={{
          top: `calc((100% - 100svh) * ${SCROLL_SERVICES_FULL + 0.01})`,
        }}
      />
      <div className={styles.stickyStage}>
        {!reduceMotion && !isCompact ? (
          <motion.video
            ref={introVideoRef}
            aria-hidden="true"
            autoPlay
            className={`${styles.heroIntroVideo} ${
              introPhase === "video"
                ? styles.heroIntroVideoOverlay
                : introPhase === "revealing"
                  ? styles.heroIntroVideoRevealing
                  : ""
            }`}
            disablePictureInPicture
            muted
            onEnded={handleIntroVideoEnded}
            onError={handleIntroVideoError}
            playsInline
            preload="auto"
            style={{ y: introPhase === "complete" ? heroExitY : undefined }}
          >
            <source src="/preload_v2.mp4" type="video/mp4" />
          </motion.video>
        ) : null}

        <motion.div
          className={styles.heroCopy}
          style={
            introPhase === "complete"
              ? { opacity: heroOpacity, y: heroExitY }
              : { opacity: 1 }
          }
        >
          <h1>
            <span className={styles.printHey}>
              Hey
              <span aria-hidden="true" className={styles.handwrittenHey}>
                Hey!
              </span>
            </span>
            <span>I&rsquo;m Miizu</span>
          </h1>
        </motion.div>

        <motion.header
          animate={
            introActive ? { y: introPhase === "video" ? "-120%" : "0%" } : false
          }
          className={styles.header}
          inert={!headerVisible || introScrollLocked}
          initial={introPhase === "complete" ? false : { y: "-120%" }}
          style={
            introPhase === "complete"
              ? { opacity: heroOpacity, y: heroExitY }
              : { opacity: 1 }
          }
          transition={{
            duration:
              introPhase === "video"
                ? 0
                : getIntroHeaderSlideDurationS(isCompact),
            ease: INTRO_SLIDE_EASE,
          }}
        >
          <button onClick={openWork} type="button">
            look at me
          </button>
          <Link href="#hero" aria-label="Back to the top">
            miizumelon
          </Link>
          <button
            onClick={(event) => openContact(event.detail === 0)}
            type="button"
          >
            Contact
          </button>
        </motion.header>

        <motion.button
          aria-label="Open the work section"
          className={styles.scrollHint}
          inert={!headerVisible || introScrollLocked}
          onClick={openWork}
          style={{ opacity: scrollHintOpacity }}
          type="button"
        >
          scroll
        </motion.button>

        <motion.section
          animate={
            introActive
              ? introPhase === "video"
                ? introPanelOffscreen
                : introPanelResting
              : false
          }
          aria-label="Showreel and selected work"
          className={styles.showreelPanel}
          initial={introActive ? introPanelOffscreen : false}
          onAnimationComplete={handleIntroCardSlideComplete}
          style={
            introActive
              ? undefined
              : {
                  scaleX: panelScaleX,
                  scaleY: panelScaleY,
                  x: panelX,
                  y: panelY,
                }
          }
          transition={
            introPhase === "revealing"
              ? getIntroCardSlideTransition(isCompact)
              : { duration: 0 }
          }
        >
          <motion.div
            className={styles.showreelSurface}
            style={{
              borderRadius: panelRadius,
              inset: surfaceInset,
            }}
          >
            <motion.div
              aria-hidden="true"
              className={styles.showreelVideoFrame}
              style={{
                scaleX: cardScaleX,
                scaleY: cardScaleY,
              }}
            >
              <video
                ref={showreelVideoRef}
                autoPlay
                className={styles.showreelVideo}
                disablePictureInPicture
                loop
                muted
                playsInline
                preload="auto"
              >
                <source src="/showreel_2026.mp4" type="video/mp4" />
              </video>
            </motion.div>

            <motion.div
              aria-hidden="true"
              className={styles.workShade}
              style={{ x: workExitX }}
            >
              <motion.div
                className={styles.workShadeMotion}
                style={{ x: workShadeEntryX }}
              >
                <div className={styles.workShadeCopy} />
                <div className={styles.workShadeEdge} />
              </motion.div>
            </motion.div>

            <WorkLines
              opacity={workExitOpacity}
              workExitX={workExitX}
              workSequenceTime={workSequenceTime}
            />
          </motion.div>
        </motion.section>

        <motion.div
          className={styles.servicesStage}
          inert={!servicesReady}
          style={
            {
              x: serviceTrackX,
              "--card-entry-gap": cardGap,
              "--card-entry-shade": cardShade,
            } as MotionStyle
          }
        >
          <ServiceOnboarding key={visit} onComplete={finishOnboarding} />
        </motion.div>
      </div>
    </div>
  );
}
