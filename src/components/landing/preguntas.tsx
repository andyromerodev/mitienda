"use client";

import { useId, useState } from "react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { Plus } from "lucide-react";
import { SUAVE } from "./movimiento";

/** Preguntas frecuentes: se abren con una animación de altura. */
export function Preguntas({ items }: { items: { pregunta: string; respuesta: string }[] }) {
  const [abierta, setAbierta] = useState<number | null>(0);
  const base = useId();

  return (
    <ul className="bg-card divide-y overflow-hidden rounded-2xl border">
      {items.map(({ pregunta, respuesta }, i) => {
        const activa = abierta === i;
        const id = `${base}-${i}`;
        return (
          <li key={pregunta}>
            <button
              type="button"
              aria-expanded={activa}
              aria-controls={id}
              onClick={() => setAbierta(activa ? null : i)}
              className="hover:bg-muted/50 focus-visible:ring-ring flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none sm:px-6 sm:py-5"
            >
              {pregunta}
              <m.span
                initial={false}
                animate={{ rotate: activa ? 45 : 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
                className={
                  "flex size-7 shrink-0 items-center justify-center rounded-full transition-colors " +
                  (activa ? "bg-emerald-600 text-white" : "bg-muted text-muted-foreground")
                }
              >
                <Plus className="size-4" />
              </m.span>
            </button>
            <AnimatePresence initial={false}>
              {activa && (
                <m.div
                  id={id}
                  key="respuesta"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.35, ease: SUAVE }}
                  className="overflow-hidden"
                >
                  <p className="text-muted-foreground px-5 pb-5 text-sm leading-relaxed sm:px-6">{respuesta}</p>
                </m.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
