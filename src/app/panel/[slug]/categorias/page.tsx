import type { Metadata } from "next";
import { count, isNotNull } from "drizzle-orm";
import { Tags } from "lucide-react";
import { Campo } from "@/components/campo";
import { Formulario } from "@/components/formulario";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { conTienda, schema } from "@/db";
import { MAX_CATEGORY_NAME } from "@/features/categories/domain/category";
import { categoryRepository } from "@/features/categories/infrastructure/category-repository";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";
import { requireMiembro, suscripcionVigente } from "@/lib/acceso";
import { crearCategoria, eliminarCategoria, moverCategoria, renombrarCategoria } from "./acciones";

export const metadata: Metadata = { title: "Categorías" };

export default async function Categories({ params }: PageProps<"/panel/[slug]/categorias">) {
  const { slug } = await params;
  const { tienda, rol } = await requireMiembro(slug, rolesForCatalogWrites());
  const products = schema.productos;
  const { categories, counts } = await conTienda(tienda.id, async (tx) => {
    const categories = await categoryRepository(tx, tienda.id).list();
    const rows = await tx
      .select({ id: products.categoriaId, total: count() })
      .from(products)
      .where(isNotNull(products.categoriaId))
      .groupBy(products.categoriaId);
    return { categories, counts: new Map(rows.map((r) => [r.id, r.total])) };
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Categorías</h1>

      <Card>
        <CardHeader>
          <CardTitle>Tus categorías</CardTitle>
          <CardDescription>
            Aparecen en tu vitrina en este orden. Si cambias un nombre, los enlaces que ya compartiste a esa categoría dejan de funcionar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <div className="text-muted-foreground flex flex-col items-center gap-2 py-8 text-center text-sm">
              <Tags className="size-8" aria-hidden />
              Aún no tienes categorías. Crea la primera abajo.
            </div>
          ) : (
            <ul className="divide-y">
              {categories.map((category, index) => {
                const total = counts.get(category.id) ?? 0;
                return (
                  <li key={category.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-1">
                      {/* The key resets the input when the saved name changes. */}
                      <Formulario
                        key={category.name}
                        action={renombrarCategoria.bind(null, slug, category.id)}
                        variante="outline"
                        className="flex flex-wrap items-center gap-2 space-y-0 [&>p]:order-last [&>p]:w-full"
                      >
                        <Input
                          name="nombre"
                          aria-label={`Nombre de la categoría ${category.name}`}
                          defaultValue={category.name}
                          required
                          maxLength={MAX_CATEGORY_NAME}
                          className="min-w-0 flex-1 basis-40"
                        />
                      </Formulario>
                      <p className="text-muted-foreground text-xs">
                        {total} {total === 1 ? "producto" : "productos"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-start gap-2">
                      <Formulario
                        action={moverCategoria.bind(null, slug, category.id, "up")}
                        boton="Subir"
                        variante="ghost"
                        enviando="Subiendo…"
                        className={index === 0 ? "invisible space-y-0" : "space-y-0"}
                      >
                        {null}
                      </Formulario>
                      <Formulario
                        action={moverCategoria.bind(null, slug, category.id, "down")}
                        boton="Bajar"
                        variante="ghost"
                        enviando="Bajando…"
                        className={index === categories.length - 1 ? "invisible space-y-0" : "space-y-0"}
                      >
                        {null}
                      </Formulario>
                      {rol === "dueno" && (
                        <Formulario
                          action={eliminarCategoria.bind(null, slug, category.id)}
                          boton="Eliminar"
                          variante="ghost"
                          enviando="Eliminando…"
                          confirmar={`¿Eliminar la categoría ${category.name}?`}
                          detalleConfirmar={
                            total
                              ? `${total === 1 ? "1 producto quedará" : `${total} productos quedarán`} sin categoría. Los productos no se borran.`
                              : "No tiene productos."
                          }
                          className="space-y-0"
                        >
                          {null}
                        </Formulario>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Nueva categoría</CardTitle>
          <CardDescription>
            {suscripcionVigente(tienda) ? "También puedes crearlas al guardar un producto." : "Tu plan venció: renuévalo para crear categorías."}
          </CardDescription>
        </CardHeader>
        {suscripcionVigente(tienda) && (
          <CardContent>
            <Formulario action={crearCategoria.bind(null, slug)} boton="Crear categoría" enviando="Creando…">
              <Campo label="Nombre" htmlFor="nueva-categoria">
                <Input id="nueva-categoria" name="nombre" required maxLength={MAX_CATEGORY_NAME} autoComplete="off" />
              </Campo>
            </Formulario>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
