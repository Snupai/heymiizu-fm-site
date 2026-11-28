"use client";

import { cancelFrame, frame } from "framer-motion";
import { ReactLenis, type LenisRef } from "lenis/react";
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import type { LenisOptions } from "lenis";

import { LENIS_OPTIONS } from "./lenis-options";

import "lenis/dist/lenis.css";

type InputFilter = NonNullable<LenisOptions["virtualScroll"]>;
export const SceneInputFilter = createContext<
  ((filter: InputFilter) => () => void) | null
>(null);

export function SmoothScroll({ children }: { children: ReactNode }) {
  const inputFilter = useRef<InputFilter | null>(null);
  const registerFilter = useCallback((filter: InputFilter) => {
    inputFilter.current = filter;
    return () => {
      inputFilter.current = null;
    };
  }, []);
  const options = useMemo<LenisOptions>(
    () => ({
      ...LENIS_OPTIONS,
      virtualScroll: (data) =>
        document.documentElement.dataset.introLock === undefined &&
        (inputFilter.current?.(data) ?? true),
    }),
    [],
  );
  const lenisRef = useRef<LenisRef>(null);

  useEffect(() => {
    const update = ({ timestamp }: { timestamp: number }) => {
      lenisRef.current?.lenis?.raf(timestamp);
    };

    frame.update(update, true);

    return () => cancelFrame(update);
  }, []);

  return (
    <ReactLenis autoRaf={false} options={options} ref={lenisRef} root>
      <SceneInputFilter.Provider value={registerFilter}>
        {children}
      </SceneInputFilter.Provider>
    </ReactLenis>
  );
}
