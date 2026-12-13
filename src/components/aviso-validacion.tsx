"use client";

import { useCallback, useId, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type Aviso = { texto: string; top: number; left: number };

function mensaje(el: Control): string {
  const v = el.validity;
  const input = el as HTMLInputElement;
  if (el.dataset.mensaje) return el.dataset.mensaje;
  if (v.valueMissing) return input.type === "file" ? "Elige un archivo" : "Completa este campo";
  if (v.typeMismatch) return input.type === "email" ? "Escribe un correo válido, ej. nombre@correo.com" : "El formato no es válido";
  if (v.tooShort) return `Usa al menos ${input.minLength} caracteres`;
  if (v.tooLong) return `Usa como máximo ${input.maxLength} caracteres`;
  if (v.badInput) return "Escribe un número válido";
  if (v.rangeUnderflow) return `El mínimo es ${input.min}`;
  if (v.rangeOverflow) return `El máximo es ${input.max}`;
  if (v.stepMismatch) return input.step === "1" || input.step === "" ? "Usa un número entero" : "Usa como máximo 2 decimales";
  if (v.patternMismatch) return input.title || "El formato no es válido";
  return el.validationMessage;
}

/**
 * Reemplaza la burbuja nativa de validación del navegador por un aviso propio,
 * pegado debajo del primer campo con error. El formulario debe tener `relative`.
 */
export function useAvisoValidacion() {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const id = useId();
  const mostrando = useRef(false);

  const onInvalidCapture = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault(); // evita la burbuja del navegador
      const el = e.target as Control;
      el.setAttribute("aria-invalid", "true");
      if (mostrando.current) return; // solo avisamos del primer campo
      mostrando.current = true;
      setTimeout(() => (mostrando.current = false), 0);

      // Un input oculto (ej. archivo) se ancla a su etiqueta visible.
      const ancla = el.getBoundingClientRect().width < 4 ? (el.closest("label") ?? el.parentElement ?? el) : el;
      const form = e.currentTarget.getBoundingClientRect();
      const r = ancla.getBoundingClientRect();
      el.setAttribute("aria-describedby", id);
      setAviso({ texto: mensaje(el), top: r.bottom - form.top + 6, left: Math.max(0, r.left - form.left) });
      el.focus({ preventScroll: true });
      ancla.scrollIntoView({ block: "center", behavior: "smooth" });
    },
    [id],
  );

  const limpiar = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      const el = e.target as Control;
      if (el.getAttribute?.("aria-invalid") === "true" && el.checkValidity?.()) {
        el.removeAttribute("aria-invalid");
        if (el.getAttribute("aria-describedby") === id) el.removeAttribute("aria-describedby");
        setAviso(null);
      }
    },
    [id],
  );

  const burbuja = aviso ? (
    <p
      id={id}
      role="alert"
      style={{ top: aviso.top, left: aviso.left }}
      className="bg-destructive animate-in fade-in-0 slide-in-from-top-1 absolute z-20 flex max-w-[calc(100%-0.5rem)] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-white shadow-md"
    >
      <span aria-hidden className="bg-destructive absolute -top-1 left-4 size-2 rotate-45" />
      <AlertCircle className="size-3.5 shrink-0" />
      {aviso.texto}
    </p>
  ) : null;

  return { onInvalidCapture, onInputCapture: limpiar, onChangeCapture: limpiar, burbuja };
}
