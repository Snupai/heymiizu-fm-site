import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { BOOKING_SERVICES, type BookingService } from "@/lib/booking-inquiry";
import { useInquiry } from "./contact/useInquiry";
import styles from "./service-onboarding.module.css";

const SERVICE_MEDIA: Record<
  BookingService,
  { poster: string; video?: string }
> = {
  "Launch Trailer": { poster: "/onboarding/launch.webp" },
  "Ad Campaign": { poster: "/onboarding/campaign.webp" },
  "Animation Support": { poster: "/onboarding/support.webp" },
};

export function ServiceOnboarding({ onComplete }: { onComplete: () => void }) {
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState<BookingService | null>(null);
  const [preview, setPreview] = useState<BookingService | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [email, setEmail] = useState("");
  const { submit, submitting, succeeded, error, pauseMessage, reset } =
    useInquiry();
  const choiceButtons = useRef(new Map<BookingService, HTMLButtonElement>());
  const title = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const locked = submitting || succeeded || leaving;

  useEffect(() => {
    if (expanded) {
      (feedback.current ?? title.current)?.focus({ preventScroll: true });
    }
  }, [expanded, pauseMessage, succeeded]);

  useEffect(() => {
    if (!succeeded) return;
    const timer = window.setTimeout(onComplete, 1600);
    return () => window.clearTimeout(timer);
  }, [succeeded, onComplete]);

  function changeService() {
    if (!selected) return;
    const choice = selected;
    reset();
    setExpanded(false);
    setSelected(null);
    setPreview(null);
    requestAnimationFrame(() => {
      choiceButtons.current.get(choice)?.focus({ preventScroll: true });
    });
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || locked || pauseMessage) return;
    await submit({
      email: email.trim(),
      source: "onboarding",
      service: selected,
    });
  }

  const columns = BOOKING_SERVICES.map((service) =>
    selected === null ? "1fr" : service === selected ? "3fr" : "0fr",
  ).join(" ");

  return (
    <section
      id="services"
      className={styles.section}
      aria-label="Choose a service"
    >
      <motion.div
        className={styles.panels}
        initial={false}
        animate={{ gridTemplateColumns: columns }}
        transition={{
          duration: reduceMotion ? 0 : 0.72,
          ease: [0.7, 0, 0.16, 1],
        }}
        onAnimationComplete={() => {
          if (selected) setExpanded(true);
        }}
      >
        {BOOKING_SERVICES.map((service) => {
          const active = (selected ?? preview) === service;
          const media = SERVICE_MEDIA[service];

          return (
            <div
              key={service}
              className={styles.panel}
              data-active={active}
              data-dimmed={Boolean(preview && !selected && !active)}
              data-selected={selected === service}
            >
              <div
                aria-hidden="true"
                className={styles.poster}
                style={{ backgroundImage: `url(${media.poster})` }}
              >
                {active && media.video && !reduceMotion && (
                  <video autoPlay loop muted playsInline src={media.video} />
                )}
              </div>
              <button
                aria-label={service}
                className={styles.choice}
                disabled={selected !== null}
                onBlur={() => setPreview(null)}
                onClick={() => setSelected(service)}
                onFocus={() => setPreview(service)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setPreview(service);
                }}
                onPointerLeave={() => setPreview(null)}
                ref={(button) => {
                  if (button) choiceButtons.current.set(service, button);
                  else choiceButtons.current.delete(service);
                }}
                type="button"
              >
                <span aria-hidden="true" className={styles.select}>
                  [ &nbsp;select&nbsp; ]
                </span>
                <span aria-hidden="true" className={styles.label}>
                  {service}
                </span>
              </button>
            </div>
          );
        })}
      </motion.div>

      {selected && expanded && (
        <div className={styles.conversion}>
          <button
            className={styles.back}
            disabled={locked}
            onClick={changeService}
            type="button"
          >
            <ArrowLeft size={17} aria-hidden="true" />
            Change service
          </button>

          <div className={styles.formArea}>
            <form
              className={styles.form}
              onSubmit={send}
              aria-hidden={Boolean(succeeded || pauseMessage)}
            >
              <h2 ref={title} tabIndex={-1} className={styles.title}>
                <label htmlFor="service-email">Where can I reach you?</label>
              </h2>
              <div className={styles.emailBar}>
                <input
                  id="service-email"
                  autoComplete="email"
                  disabled={locked || Boolean(pauseMessage)}
                  maxLength={120}
                  name="email"
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (error) reset();
                  }}
                  placeholder="Your email address"
                  required
                  type="email"
                  value={email}
                />
                <button
                  disabled={locked || Boolean(pauseMessage)}
                  type="submit"
                >
                  {submitting ? "Sending…" : "Send"}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
              {error && !pauseMessage && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}
            </form>

            {(succeeded || pauseMessage) && (
              <div
                className={styles.feedback}
                role="status"
                ref={feedback}
                tabIndex={-1}
              >
                {succeeded ? (
                  <>
                    <span className={styles.check}>
                      <Check size={24} aria-hidden="true" />
                    </span>
                    <p>Got it. I’ll reply within 24h.</p>
                  </>
                ) : (
                  <p>{pauseMessage}</p>
                )}
              </div>
            )}
          </div>

          <button
            className={styles.skip}
            disabled={locked}
            onClick={() => {
              setLeaving(true);
              onComplete();
            }}
            type="button"
          >
            Skip
          </button>
        </div>
      )}
    </section>
  );
}
