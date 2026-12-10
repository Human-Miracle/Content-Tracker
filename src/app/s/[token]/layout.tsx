import type { Metadata } from "next";

/**
 * A share link is private by being unguessable, so the one thing every page under it must
 * carry is a refusal to be indexed. Set here, inherited by both routes.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ShareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
