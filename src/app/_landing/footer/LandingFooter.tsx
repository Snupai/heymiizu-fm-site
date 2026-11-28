"use client";

import { Check, Folder, FolderOpen, Send } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { useInquiry } from "../contact/useInquiry";
import styles from "./landing-footer.module.css";

function focusEmail(input: HTMLInputElement | null) {
  input?.focus({ preventScroll: true });
}

export function LandingFooter() {
  const [folderOpen, setFolderOpen] = useState(true);
  const [editing, setEditing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { submit, submitting, succeeded, error, pauseMessage, reset } =
    useInquiry();
  const showInput = editing && !succeeded && !pauseMessage;
  const FolderIcon = folderOpen ? FolderOpen : Folder;

  return (
    <footer
      id="footer"
      aria-label="Contact Miizu"
      className={styles.footer}
      tabIndex={-1}
    >
      <div className={styles.content}>
        <p className={styles.copy}>
          {pauseMessage ??
            "No brief needed, drop your email and I'll reply within 24h."}
        </p>
        <div
          className={styles.morph}
          data-editing={showInput}
          data-sent={succeeded}
        >
          {succeeded ? (
            <span className={styles.receipt} role="status">
              <Check aria-hidden="true" /> Email sent
            </span>
          ) : showInput ? (
            <form
              className={styles.form}
              aria-label="Say hi to Miizu"
              aria-busy={submitting}
              onSubmit={(event) => {
                event.preventDefault();
                const email = new FormData(event.currentTarget).get("email");
                if (typeof email === "string")
                  void submit({ source: "footer", email });
              }}
              onKeyDown={(event) => {
                if (event.key !== "Escape" || submitting) return;
                event.preventDefault();
                reset();
                setEditing(false);
                requestAnimationFrame(() =>
                  trigger.current?.focus({ preventScroll: true }),
                );
              }}
            >
              <input
                aria-label="Your email address"
                aria-describedby={error ? "footer-email-error" : undefined}
                autoComplete="email"
                autoCapitalize="none"
                inputMode="email"
                maxLength={120}
                name="email"
                onChange={error ? reset : undefined}
                placeholder="type email"
                readOnly={submitting}
                ref={focusEmail}
                required
                spellCheck={false}
                type="email"
              />
              <button
                aria-label={submitting ? "Sending email" : "Send email"}
                className={styles.send}
                disabled={submitting}
                type="submit"
              >
                <Send aria-hidden="true" />
              </button>
            </form>
          ) : (
            <button
              className={styles.trigger}
              disabled={Boolean(pauseMessage)}
              onClick={() => setEditing(true)}
              ref={trigger}
              type="button"
            >
              Say hi
            </button>
          )}
        </div>
        {error && (
          <p className={styles.error} id="footer-email-error" role="alert">
            {error}
          </p>
        )}

        <nav aria-label="About Miizu and legal" className={styles.folder}>
          <button
            aria-controls="footer-folder-links"
            aria-expanded={folderOpen}
            className={styles.folderToggle}
            onClick={() => setFolderOpen(!folderOpen)}
            type="button"
          >
            <FolderIcon aria-hidden="true" />
            Miizu
          </button>
          <div
            className={styles.branch}
            data-open={folderOpen}
            inert={!folderOpen}
            id="footer-folder-links"
          >
            <div className={styles.branchInner}>
              <ul className={styles.links}>
                <li>
                  <Link href="/imprint">Imprint</Link>
                </li>
                <li>
                  <Link href="/privacy">Privacy</Link>
                </li>
                <li>
                  <a href="#hero">Who is Miizu?</a>
                </li>
              </ul>
            </div>
          </div>
        </nav>
      </div>
    </footer>
  );
}
