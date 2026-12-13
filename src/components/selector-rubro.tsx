"use client";

import {
  Apple,
  BookOpen,
  Cake,
  Car,
  Dumbbell,
  Flower2,
  Gem,
  Hammer,
  House,
  PawPrint,
  Pill,
  Puzzle,
  Shirt,
  Smartphone,
  Sparkles,
  Sprout,
  Store,
  UtensilsCrossed,
  Wine,
  type LucideIcon,
} from "lucide-react";
import { Selector } from "@/components/ui/selector";
import { RUBROS, type Rubro } from "@/lib/utils";

const ICONOS: Record<Rubro, LucideIcon> = {
  minimarket: Apple,
  botica: Pill,
  ropa: Shirt,
  belleza: Sparkles,
  joyeria: Gem,
  repuestos: Car,
  ferreteria: Hammer,
  tecnologia: Smartphone,
  libreria: BookOpen,
  jugueteria: Puzzle,
  hogar: House,
  mascotas: PawPrint,
  panaderia: Cake,
  restaurante: UtensilsCrossed,
  licoreria: Wine,
  deportes: Dumbbell,
  agro: Sprout,
  regalos: Flower2,
  otro: Store,
};

const OPCIONES = (Object.keys(RUBROS) as Rubro[]).map((id) => {
  const Icono = ICONOS[id];
  return { valor: id, etiqueta: RUBROS[id].nombre, icono: <Icono /> };
});

/** Selector de rubro con ícono por rubro. Un rubro viejo que ya no exista cae en "Otro". */
export function SelectorRubro({ id, name, defaultValue }: { id?: string; name: string; defaultValue?: string | null }) {
  const valor = defaultValue && defaultValue in RUBROS ? defaultValue : "otro";
  return <Selector id={id} name={name} opciones={OPCIONES} defaultValue={valor} />;
}
