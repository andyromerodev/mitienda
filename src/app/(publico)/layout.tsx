import { BotonSoporte } from "@/components/boton-soporte";

export default function PublicoLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <BotonSoporte />
    </>
  );
}
