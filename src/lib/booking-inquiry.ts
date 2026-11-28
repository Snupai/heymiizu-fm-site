export const BOOKING_SERVICES = [
  "Launch Trailer",
  "Ad Campaign",
  "Animation Support",
] as const;

export type BookingService = (typeof BOOKING_SERVICES)[number];

export type BookingInquiry =
  | { source: "onboarding"; service: BookingService; email: string }
  | { source: "footer"; email: string };
