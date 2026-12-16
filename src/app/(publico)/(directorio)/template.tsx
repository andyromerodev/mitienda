import { ViewTransition } from "react";

/** Remounts per directory route so enter/exit view transitions run on navigation. */
export default function DirectorioTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="fade-in" exit="fade-out" default="none">
      {children}
    </ViewTransition>
  );
}
