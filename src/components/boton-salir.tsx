"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

export function BotonSalir() {
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={saliendo}
      onClick={async () => {
        setSaliendo(true);
        await authClient.signOut();
        router.push("/ingresar");
        router.refresh();
      }}
    >
      {saliendo ? <Loader2 className="animate-spin" /> : <LogOut />} Salir
    </Button>
  );
}
