"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Formulario } from "@/components/formulario";
import type { EstadoAccion } from "@/lib/acciones";

export function FormularioMovimiento({ action }: { action: (e: EstadoAccion, d: FormData) => Promise<EstadoAccion> }) {
  const [tipo, setTipo] = useState("entrada");
  return (
    <Formulario action={action} boton="Registrar" variante="secondary" className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <NativeSelect name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} className="w-36">
          <option value="entrada">Entrada (+)</option>
          <option value="salida">Salida (−)</option>
          <option value="ajuste">Ajuste (conteo)</option>
          <option value="devolucion">Devolución (+)</option>
        </NativeSelect>
        <Input
          name="cantidad"
          type="number"
          min="0"
          step="1"
          required
          placeholder={tipo === "ajuste" ? "Stock contado" : "Cantidad"}
          className="w-32"
        />
        {tipo === "entrada" && <Input name="costoUnitario" type="number" min="0" step="0.01" placeholder="Costo unit." className="w-32" />}
        <Input name="nota" placeholder="Nota (opcional)" className="min-w-40 flex-1" />
      </div>
    </Formulario>
  );
}
