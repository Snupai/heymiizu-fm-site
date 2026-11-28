"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import type { BookingService } from "@/lib/booking-inquiry";
import { formatPauseUntilDate } from "@/lib/contact-settings";

type Submission =
  | { source: "onboarding"; email: string; service: BookingService }
  | { source: "footer"; email: string };

type ContactResponse = {
  paused?: boolean;
  pauseUntil?: string | null;
  success?: boolean;
  error?: string;
};

const Availability = createContext<{
  pauseMessage: string | null;
  setPauseMessage: (message: string) => void;
} | null>(null);

function pausedMessage(until?: string | null) {
  return until
    ? `Commissions are paused until ${formatPauseUntilDate(until)}.`
    : "Commissions are currently paused.";
}

export function InquiryAvailabilityProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [pauseMessage, setPauseMessage] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAvailability() {
      try {
        const response = await fetch("/api/contact", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) return;
        const status = (await response.json()) as ContactResponse;
        if (status.paused && !controller.signal.aborted) {
          setPauseMessage(pausedMessage(status.pauseUntil));
        }
      } catch {
        // The POST checks availability again before accepting an inquiry.
      }
    }

    void loadAvailability();
    return () => controller.abort();
  }, []);

  return (
    <Availability.Provider value={{ pauseMessage, setPauseMessage }}>
      {children}
    </Availability.Provider>
  );
}

export function useInquiry() {
  const availability = useContext(Availability);
  const pending = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!availability)
    throw new Error("InquiryAvailabilityProvider is required.");
  const { pauseMessage, setPauseMessage } = availability;

  function reset() {
    setError(null);
    setSucceeded(false);
  }

  async function submit(inquiry: Submission): Promise<boolean> {
    if (pending.current || succeeded || pauseMessage) return false;
    pending.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...inquiry, email: inquiry.email.trim() }),
      });
      const result = (await response.json()) as ContactResponse;

      if (response.status === 423 && result.paused) {
        setPauseMessage(pausedMessage(result.pauseUntil));
        return false;
      }
      if (!response.ok || result.success !== true) {
        setError(result.error ?? "Couldn't send your email. Please try again.");
        return false;
      }
      setSucceeded(true);
      return true;
    } catch {
      setError("Couldn't reach Miizu. Check your connection and try again.");
      return false;
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  return { submit, submitting, succeeded, error, pauseMessage, reset };
}
