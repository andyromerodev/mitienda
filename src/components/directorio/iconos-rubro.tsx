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
import type { Rubro } from "@/lib/utils";

/** Ícono por rubro para Clasificados y Ofertas (mismos que el selector del panel). */
export const ICONOS_RUBRO: Record<Rubro, LucideIcon> = {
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

export function IconoRubro({ rubro, className }: { rubro: string; className?: string }) {
  const Icono = ICONOS_RUBRO[rubro as Rubro] ?? Store;
  return <Icono className={className} />;
}
