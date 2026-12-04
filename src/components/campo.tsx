import { Label } from "@/components/ui/label";

export function Campo({ label, htmlFor, ayuda, children }: { label: string; htmlFor?: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {ayuda && <p className="text-muted-foreground text-xs">{ayuda}</p>}
    </div>
  );
}
