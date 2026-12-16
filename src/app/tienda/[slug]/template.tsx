import { ViewTransition } from "react";

/** Remounts per storefront route so enter/exit view transitions run on navigation. */
export default function TiendaTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="fade-in" exit="fade-out" default="none">
      {children}
    </ViewTransition>
  );
}
