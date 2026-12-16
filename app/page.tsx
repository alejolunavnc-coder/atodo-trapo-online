import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import CatalogoHome from "@/src/components/CatalogoHome";
import { obtenerCatalogo } from "@/src/lib/catalogo";
import type { Producto } from "@/src/types/producto";

// El catálogo público se comparte durante 30 segundos. El API del
// administrador continúa leyendo los datos e imágenes sin caché.
const obtenerCatalogoPublico = unstable_cache(
  async () => (await obtenerCatalogo()).filas as unknown as Producto[],
  ["atodo-trapo-catalogo-publico-v1"],
  { revalidate: 30 },
);

export default async function Home() {
  await connection();
  try {
    const productos = await obtenerCatalogoPublico();
    return <CatalogoHome productos={productos} />;
  } catch (error) {
    console.error("Error preparando el catálogo público:", error);
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center text-[#123A72]">
        <h1 className="text-xl font-bold">No pudimos cargar el catálogo</h1>
        <p>Volvé a intentar en unos segundos.</p>
        <a href="/" className="rounded-xl bg-[#123A72] px-5 py-3 font-bold text-white">
          Reintentar
        </a>
      </main>
    );
  }
}
