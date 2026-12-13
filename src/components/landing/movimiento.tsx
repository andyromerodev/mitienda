"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  LazyMotion,
  MotionConfig,
  domAnimation,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  type Variants,
} from "motion/react";
import * as m from "motion/react-m";
import { cn } from "@/lib/utils";

/**
 * Piezas de animación de la landing, hechas con Motion (motion.dev).
 * - LazyMotion + `m` y solo `domAnimation` para que el bundle quede liviano.
 * - MotionConfig reducedMotion="user": si la persona pidió menos movimiento,
 *   se quitan los desplazamientos y solo queda el cambio de opacidad.
 */

export const SUAVE = [0.22, 1, 0.36, 1] as const;

export function ProveedorMovimiento({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/** Aparece al entrar en pantalla (sube un poco y se hace visible). */
export function Aparecer({
  children,
  className,
  retraso = 0,
  y = 24,
}: {
  children: ReactNode;
  className?: string;
  retraso?: number;
  y?: number;
}) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, ease: SUAVE, delay: retraso }}
    >
      {children}
    </m.div>
  );
}

const contenedor: Variants = {
  oculto: {},
  visible: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const hijo: Variants = {
  oculto: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: SUAVE } },
};

/** Contenedor que hace aparecer a sus hijos <Item> uno tras otro. */
export function Escalonado({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div
      className={className}
      variants={contenedor}
      initial="oculto"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
    >
      {children}
    </m.div>
  );
}

/** Hijo de <Escalonado>. Con `elevar`, se levanta un poco al pasar el mouse. */
export function Item({ children, className, elevar }: { children: ReactNode; className?: string; elevar?: boolean }) {
  return (
    <m.div
      className={className}
      variants={hijo}
      whileHover={elevar ? { y: -6, transition: { type: "spring", stiffness: 300, damping: 20 } } : undefined}
    >
      {children}
    </m.div>
  );
}

/** Envoltura para botones: crece un poco al pasar el mouse y se hunde al tocar. */
export function Presionable({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div
      className={cn("inline-flex", className)}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
    >
      {children}
    </m.div>
  );
}

/** Barra superior: transparente arriba y con fondo difuminado al bajar. */
export function Encabezado({ children }: { children: ReactNode }) {
  const { scrollY } = useScroll();
  const [bajo, setBajo] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setBajo(y > 12));
  return (
    <m.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: SUAVE }}
      className={cn(
        "sticky top-0 z-30 border-b transition-[background-color,border-color,box-shadow] duration-300",
        bajo ? "bg-background/80 border-border shadow-sm backdrop-blur-md" : "border-transparent bg-transparent",
      )}
    >
      {children}
    </m.header>
  );
}

/** Texto del hero: cada bloque entra en cascada al cargar la página. */
export function EntradaHero({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div
      className={className}
      initial="oculto"
      animate="visible"
      variants={{ oculto: {}, visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } } }}
    >
      {children}
    </m.div>
  );
}

export function PiezaHero({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div className={className} variants={hijo}>
      {children}
    </m.div>
  );
}

/** Subrayado a mano que se dibuja debajo de una palabra. */
export function Subrayado({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <span className="relative z-10">{children}</span>
      <svg
        aria-hidden
        viewBox="0 0 300 20"
        preserveAspectRatio="none"
        className="absolute -bottom-1 left-0 h-3 w-full text-emerald-500 sm:-bottom-2 sm:h-4"
      >
        <m.path
          d="M4 14 C 60 4, 140 4, 296 10"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, delay: 0.7, ease: "easeInOut" }}
        />
      </svg>
    </span>
  );
}

/** Flota suavemente arriba y abajo (se queda quieto con movimiento reducido). */
export function Flotar({
  children,
  className,
  retraso = 0,
  distancia = 8,
}: {
  children: ReactNode;
  className?: string;
  retraso?: number;
  distancia?: number;
}) {
  const reducir = useReducedMotion();
  return (
    <m.div
      className={className}
      animate={reducir ? undefined : { y: [0, -distancia, 0] }}
      transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: retraso }}
    >
      {children}
    </m.div>
  );
}

/** Cinta que corre sola con los rubros. Con movimiento reducido queda fija. */
export function Cinta({ elementos }: { elementos: string[] }) {
  const reducir = useReducedMotion();
  if (reducir) {
    return (
      <ul className="flex flex-wrap justify-center gap-2 px-4">
        {elementos.map((e) => (
          <li key={e} className="bg-background rounded-full border px-4 py-1.5 text-sm">
            {e}
          </li>
        ))}
      </ul>
    );
  }
  const doble = [...elementos, ...elementos];
  return (
    <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
      <m.ul
        className="flex w-max gap-3"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
      >
        {doble.map((e, i) => (
          <li
            key={i}
            aria-hidden={i >= elementos.length || undefined}
            className="bg-background rounded-full border px-4 py-1.5 text-sm whitespace-nowrap"
          >
            {e}
          </li>
        ))}
      </m.ul>
    </div>
  );
}

/** Línea que se va llenando mientras bajas por la sección de pasos. */
export function LineaProgreso({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 55%"] });
  const escala = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  return (
    <div ref={ref} className={cn("relative", className)}>
      <div aria-hidden className="bg-border absolute top-6 bottom-6 left-6 w-0.5 sm:top-6 sm:right-[16.66%] sm:bottom-auto sm:left-[16.66%] sm:h-0.5 sm:w-auto">
        <m.div
          className="h-full w-full origin-top bg-emerald-500 sm:hidden"
          style={{ scaleY: escala }}
        />
        <m.div
          className="hidden h-full w-full origin-left bg-emerald-500 sm:block"
          style={{ scaleX: escala }}
        />
      </div>
      {children}
    </div>
  );
}

/** Número del paso: aparece con un pequeño rebote. */
export function NumeroPaso({ n }: { n: number }) {
  return (
    <m.span
      initial={{ scale: 0.4, opacity: 0 }}
      whileInView={{ scale: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.8 }}
      transition={{ type: "spring", stiffness: 380, damping: 18, delay: 0.1 * n }}
      className="bg-foreground text-background relative z-10 flex size-12 shrink-0 items-center justify-center rounded-full text-lg font-bold ring-8 ring-[var(--fondo-seccion,var(--background))]"
    >
      {n}
    </m.span>
  );
}
