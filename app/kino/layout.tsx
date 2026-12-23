import type { ReactNode } from "react";

export default function KinoLayout({ children }: { children: ReactNode }) {
  return <div className="kino-root">{children}</div>;
}
