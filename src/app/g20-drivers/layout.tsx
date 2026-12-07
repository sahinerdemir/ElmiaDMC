import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "G20 Summit Driver Vetting & Registration | ELMIA DMC",
  description:
    "Official G20 driver vetting and accreditation submission form for ELMIA DMC fleet operations.",
  robots: {
    index: false,
    follow: false,
    nocache: true
  }
};

export default function G20DriversLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
