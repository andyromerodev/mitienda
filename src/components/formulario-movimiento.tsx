"use client";

import { useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, ClipboardCheck, Undo2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Selector } from "@/components/ui/selector";
import { Formulario } from "@/components/formulario";
import type { EstadoAccion } from "@/lib/acciones";

export function FormularioMovimiento({ action }: { action: (e: EstadoAccion, d: FormData) => Promise<EstadoAccion> }) {
  const [tipo, setTipo] = useState("entrada");
  return (
    <Formulario action={action} boton="Registrar" variante="secondary" className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <div className="w-40">
          <Selector
            name="tipo"
            aria-label="Tipo de movimiento"
            value={tipo}
            onValueChange={setTipo}
            opciones={[
              { valor: "entrada", etiqueta: "Entrada (+)", descripcion: "Compra o reposición", icono: <ArrowDownToLine /> },
              { valor: "salida", etiqueta: "Salida (−)", descripcion: "Venta, merma o uso", icono: <ArrowUpFromLine /> },
              { valor: "ajuste", etiqueta: "Ajuste (conteo)", descripcion: "Fija el stock que contaste", icono: <ClipboardCheck /> },
              { valor: "devolucion", etiqueta: "Devolución (+)", descripcion: "Un cliente devolvió", icono: <Undo2 /> },
            ]}
          />
        </div>
        <Input
          name="cantidad"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          required
          placeholder={tipo === "ajuste" ? "Stock contado" : "Cantidad"}
          className="w-32"
        />
        {tipo === "entrada" && <Input name="costoUnitario" type="number" inputMode="decimal" min="0" step="0.01" placeholder="Costo unit." className="w-32" />}
        <Input name="nota" placeholder="Nota (opcional)" className="min-w-40 flex-1" />
      </div>
    </Formulario>
  );
}
