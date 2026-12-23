import type { ReactNode } from "react";

export default function SearchLayout({ children }: { children: ReactNode }) {
  return <div className="search-root">{children}</div>;
}
