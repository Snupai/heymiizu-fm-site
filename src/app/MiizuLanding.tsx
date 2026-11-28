"use client";

import { InquiryAvailabilityProvider } from "./_landing/contact/useInquiry";
import { LandingFooter } from "./_landing/footer/LandingFooter";
import { HeroWorkScene } from "./_landing/scene/HeroWorkScene";
import { SmoothScroll } from "./_landing/scene/SmoothScroll";
import { useIntroLayout } from "./_landing/scene/useIntroLayout";
import styles from "./miizu-landing.module.css";

export default function MiizuLanding() {
  const layout = useIntroLayout();

  if (!layout) return <main aria-busy="true" className={styles.site} />;

  return (
    <InquiryAvailabilityProvider>
      <SmoothScroll>
        <main className={styles.site}>
          <HeroWorkScene layout={layout} />
          <LandingFooter />
        </main>
      </SmoothScroll>
    </InquiryAvailabilityProvider>
  );
}
