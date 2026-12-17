import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Check,
  Layers,
  MessageCircle,
  Smartphone,
  Store,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DIAS_PRUEBA } from "@/lib/limites";
import { enlaceSoporte } from "@/lib/contacto";
import {
  Aparecer,
  Cinta,
  Encabezado,
  EntradaHero,
  Escalonado,
  Item,
  LineaProgreso,
  NumeroPaso,
  PiezaHero,
  Presionable,
  ProveedorMovimiento,
  Subrayado,
} from "@/components/landing/movimiento";
import { MaquetaCelular } from "@/components/landing/maqueta-celular";
import { MenuMovil } from "@/components/landing/menu-movil";
import { Preguntas } from "@/components/landing/preguntas";
import { ID_CONTENEDOR, SCRIPT_TEMA, SelectorTema } from "@/components/landing/tema";

const RUBROS = [
  "Bodegas",
  "Minimarkets",
  "Ferreterías",
  "Repuestos de moto",
  "Boutiques",
  "Librerías",
  "Farmacias",
  "Panaderías",
  "Tiendas de celulares",
  "Cosméticos",
  "Juguerías",
  "Veterinarias",
];

const FUNCIONES = [
  {
    icono: Store,
    titulo: "Tu vitrina en línea",
    texto: "Una página propia con tus productos, fotos y precios. La compartes por WhatsApp, Facebook o Instagram.",
  },
  {
    icono: MessageCircle,
    titulo: "Pedidos por WhatsApp",
    texto: "Tus clientes ven tu catálogo y te escriben directo a tu WhatsApp. Tú respondes como siempre, sin apps nuevas.",
  },
  {
    icono: Boxes,
    titulo: "Inventario al día",
    texto: "Cada entrada, salida y venta queda registrada. Sabes cuánto tienes y qué te toca reponer.",
  },
  {
    icono: Layers,
    titulo: "Tallas, colores y medidas",
    texto: "Un mismo producto con sus variantes, cada una con su precio y su stock.",
  },
  {
    icono: Users,
    titulo: "Trabaja con tu equipo",
    texto: "Invita a quien te ayuda en el negocio para que registre ventas y movimientos.",
  },
  {
    icono: Wallet,
    titulo: "Pagas con Yape",
    texto: "Sin tarjeta de crédito. Yapeas tu plan, subes la captura y lo activamos.",
  },
];

const PASOS = [
  { titulo: "Crea tu cuenta", texto: "Regístrate con tu correo y ponle nombre a tu negocio. Toma un par de minutos." },
  { titulo: "Sube tus productos", texto: "Desde el celular: foto, precio y cuánto tienes. Listo." },
  { titulo: "Comparte tu enlace", texto: "Pásalo por WhatsApp y empieza a recibir pedidos." },
];

const PREGUNTAS = [
  {
    pregunta: "¿Necesito saber de computadoras?",
    respuesta: "No. Todo se maneja desde el celular, con pantallas simples: subes una foto, pones el precio y listo.",
  },
  {
    pregunta: "¿Cuánto dura la prueba gratis?",
    respuesta: `${DIAS_PRUEBA} días con todo incluido. No te pedimos tarjeta para empezar.`,
  },
  {
    pregunta: "¿Cómo pago mi plan?",
    respuesta: "Por Yape. Yapeas el monto del plan, subes la captura desde tu panel y lo activamos apenas verifiquemos el pago.",
  },
  {
    pregunta: "¿Mis clientes tienen que instalar algo?",
    respuesta: "No. Abren tu enlace en el navegador del celular, eligen sus productos y te escriben por WhatsApp.",
  },
  {
    pregunta: "¿Puede ayudarme alguien más con la tienda?",
    respuesta: "Sí. Desde tu panel invitas a tu equipo para que registre ventas y movimientos de inventario.",
  },
];

function BotonRegistro({ texto = "Crear mi tienda gratis", invertido = false }: { texto?: string; invertido?: boolean }) {
  return (
    <Presionable>
      <Button
        size="lg"
        asChild
        className={
          invertido
            ? "group h-12 bg-white px-7 text-base text-zinc-950 hover:bg-white/90"
            : "group h-12 px-7 text-base shadow-lg shadow-emerald-900/15 dark:shadow-emerald-400/10"
        }
      >
        <Link href="/registro">
          {texto}
          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </Button>
    </Presionable>
  );
}

export default function Inicio() {
  return (
    <div
      id={ID_CONTENEDOR}
      suppressHydrationWarning
      className="bg-background text-foreground flex flex-1 flex-col transition-colors duration-300"
    >
      {/* Aplica el tema guardado antes de pintar (evita el parpadeo). */}
      <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      <ProveedorMovimiento>
        <main className="flex-1 overflow-x-clip">
          <Encabezado>
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
              <Link href="/" className="flex items-center gap-2 text-lg font-semibold">
                <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm">
                  <Store className="size-4" />
                </span>
                <span>MiTienda</span>
              </Link>
              <nav aria-label="Secciones" className="text-muted-foreground hidden items-center gap-6 text-sm md:flex">
                <a href="#funciones" className="hover:text-foreground transition-colors">
                  Funciones
                </a>
                <a href="#como-funciona" className="hover:text-foreground transition-colors">
                  Cómo funciona
                </a>
                <a href="#preguntas" className="hover:text-foreground transition-colors">
                  Preguntas
                </a>
                <Link href="/clasificados" className="hover:text-foreground transition-colors">
                  Clasificados
                </Link>
                <Link href="/ofertas" className="hover:text-foreground transition-colors">
                  Ofertas
                </Link>
              </nav>
              <div className="hidden items-center gap-2 md:flex">
                <SelectorTema />
                <Button variant="ghost" asChild className="px-4">
                  <Link href="/ingresar">Ingresar</Link>
                </Button>
                <Presionable>
                  <Button asChild className="px-4">
                    <Link href="/registro">Crear mi tienda</Link>
                  </Button>
                </Presionable>
              </div>
              <MenuMovil />
            </div>
          </Encabezado>

          {/* Hero */}
          <section className="relative">
            <div aria-hidden className="absolute inset-x-0 -top-16 -z-10 h-[760px] overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--color-emerald-100),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--color-emerald-500)_18%,transparent),transparent_60%)]" />
              <div className="absolute inset-0 bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)] [background-size:22px_22px]" />
            </div>
            <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-10 pb-20 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:pb-28">
              <EntradaHero className="text-center lg:text-left">
                <PiezaHero>
                  <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-1 text-sm font-medium text-emerald-800 backdrop-blur dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:hidden" />
                      <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                    </span>
                    Hecho para negocios del Perú
                  </span>
                </PiezaHero>
                <PiezaHero>
                  <h1 className="mt-5 text-4xl leading-[1.08] font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                    Tu negocio <Subrayado>en línea</Subrayado>, con{" "}
                    <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent dark:from-emerald-400 dark:to-teal-300">
                      inventario incluido
                    </span>
                  </h1>
                </PiezaHero>
                <PiezaHero>
                  <p className="text-muted-foreground mx-auto mt-6 max-w-xl text-lg text-pretty lg:mx-0">
                    De la bodega a los repuestos de moto: muestra tus productos en tu propia página, recibe pedidos por
                    WhatsApp y controla tu stock desde el celular.
                  </p>
                </PiezaHero>
                <PiezaHero className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                  <BotonRegistro />
                  <Button variant="ghost" size="lg" asChild className="h-12 text-base">
                    <a href="#como-funciona">¿Cómo funciona?</a>
                  </Button>
                </PiezaHero>
                <PiezaHero>
                  <ul className="text-muted-foreground mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm lg:justify-start">
                    {[`${DIAS_PRUEBA} días gratis`, "Sin tarjeta", "Pagas con Yape"].map((t) => (
                      <li key={t} className="flex items-center gap-1.5">
                        <Check className="size-4 text-emerald-600 dark:text-emerald-400" /> {t}
                      </li>
                    ))}
                  </ul>
                </PiezaHero>
              </EntradaHero>

              <div className="pt-2">
                <MaquetaCelular />
              </div>
            </div>
          </section>

          {/* Rubros */}
          <section className="bg-muted/40 border-y py-8">
            <Aparecer y={12}>
              <p className="text-muted-foreground mb-4 text-center text-sm font-medium">
                Funciona para todo tipo de negocio
              </p>
              <Cinta elementos={RUBROS} />
            </Aparecer>
          </section>

          {/* Funciones */}
          <section id="funciones" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-20 sm:py-28">
            <Aparecer className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold tracking-wide text-emerald-600 uppercase dark:text-emerald-400">
                Funciones
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                Todo lo que tu negocio necesita, en un solo lugar
              </h2>
              <p className="text-muted-foreground mt-4 text-lg text-pretty">
                Sin cuadernos ni hojas de cálculo. Lo manejas desde el celular, como WhatsApp.
              </p>
            </Aparecer>
            <Escalonado className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FUNCIONES.map(({ icono: Icono, titulo, texto }) => (
                <Item
                  key={titulo}
                  elevar
                  className="group bg-card relative overflow-hidden rounded-2xl border p-6 transition-[box-shadow,border-color] duration-300 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-900/5 dark:hover:border-emerald-500/40 dark:hover:shadow-emerald-500/5"
                >
                  <div
                    aria-hidden
                    className="absolute -top-16 -right-16 size-40 rounded-full bg-emerald-400/0 blur-2xl transition-colors duration-500 group-hover:bg-emerald-400/15"
                  />
                  <span className="relative flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-colors duration-300 group-hover:bg-emerald-600 group-hover:text-white dark:bg-emerald-500/10 dark:text-emerald-300">
                    <Icono className="size-5" />
                  </span>
                  <h3 className="relative mt-4 text-lg font-semibold">{titulo}</h3>
                  <p className="text-muted-foreground relative mt-1.5 text-sm leading-relaxed">{texto}</p>
                </Item>
              ))}
            </Escalonado>
          </section>

          {/* Cómo funciona */}
          <section
            id="como-funciona"
            className="bg-muted/40 scroll-mt-16 border-y py-20 [--fondo-seccion:color-mix(in_oklab,var(--muted)_40%,var(--background))] sm:py-28"
          >
            <div className="mx-auto max-w-6xl px-4">
              <Aparecer className="mx-auto max-w-2xl text-center">
                <p className="text-sm font-semibold tracking-wide text-emerald-600 uppercase dark:text-emerald-400">
                  Cómo funciona
                </p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Tu tienda lista en 3 pasos</h2>
                <p className="text-muted-foreground mt-4 text-lg">No necesitas saber de computadoras.</p>
              </Aparecer>
              <LineaProgreso className="mt-14">
                <ol className="grid gap-10 sm:grid-cols-3 sm:gap-6">
                  {PASOS.map((p, i) => (
                    <li key={p.titulo} className="flex gap-5 sm:flex-col sm:items-center sm:text-center">
                      <NumeroPaso n={i + 1} />
                      <Aparecer retraso={0.1 * i} y={16} className="pt-2 sm:pt-0">
                        <h3 className="text-lg font-semibold">{p.titulo}</h3>
                        <p className="text-muted-foreground mt-1 max-w-xs text-sm leading-relaxed">{p.texto}</p>
                      </Aparecer>
                    </li>
                  ))}
                </ol>
              </LineaProgreso>
            </div>
          </section>

          {/* Preguntas frecuentes */}
          <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-16 px-4 py-20 sm:py-28">
            <Aparecer className="text-center">
              <p className="text-sm font-semibold tracking-wide text-emerald-600 uppercase dark:text-emerald-400">
                Preguntas frecuentes
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">¿Tienes dudas?</h2>
            </Aparecer>
            <Aparecer className="mt-10" retraso={0.1}>
              <Preguntas items={PREGUNTAS} />
            </Aparecer>
          </section>

          {/* Llamado final */}
          <section className="mx-auto max-w-6xl px-4 pb-20 sm:pb-28">
            <Aparecer>
              <div className="relative overflow-hidden rounded-3xl bg-zinc-950 px-6 py-14 text-center text-white ring-1 ring-white/10 sm:px-12 sm:py-20">
                <div aria-hidden className="absolute -top-24 -right-24 size-72 rounded-full bg-emerald-500/30 blur-3xl" />
                <div aria-hidden className="absolute -bottom-24 -left-24 size-72 rounded-full bg-amber-400/20 blur-3xl" />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)] [background-size:20px_20px]"
                />
                <div className="relative">
                  <Smartphone className="mx-auto size-10 text-emerald-400" />
                  <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                    Abre tu tienda en línea hoy y véndele a todo tu barrio
                  </h2>
                  <p className="mx-auto mt-4 max-w-xl text-lg text-white/70">
                    Pruébalo gratis por {DIAS_PRUEBA} días. Si te gusta, pagas tu plan con Yape.
                  </p>
                  <div className="mt-8 flex flex-col items-center gap-4">
                    <BotonRegistro texto="Empezar gratis" invertido />
                    <a
                      href={enlaceSoporte("Hola, quiero saber más sobre MiTienda.")}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-white/70 underline-offset-4 hover:text-white hover:underline"
                    >
                      ¿Tienes dudas? Escríbenos por WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            </Aparecer>
          </section>

          <footer className="text-muted-foreground border-t py-8 pb-24 text-center text-sm sm:pb-8">
            <div className="mb-3 flex flex-wrap justify-center gap-6">
              <Link href="/clasificados" className="hover:text-foreground transition-colors">
                Clasificados
              </Link>
              <Link href="/ofertas" className="hover:text-foreground transition-colors">
                Ofertas
              </Link>
              <Link href="/privacidad" className="hover:text-foreground transition-colors">
                Privacidad
              </Link>
              <Link href="/eliminar-cuenta" className="hover:text-foreground transition-colors">
                Eliminar cuenta
              </Link>
            </div>
            © {new Date().getFullYear()} MiTienda · Hecho en Perú para los negocios del Perú
          </footer>
        </main>
      </ProveedorMovimiento>
    </div>
  );
}
