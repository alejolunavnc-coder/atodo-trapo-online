import { after, NextResponse } from "next/server";
import { adminAutorizado } from "@/src/lib/adminAuth";
import { destroyManagedImage, isReferenced, readRegistry, uploadManagedImage, writeRegistry } from "@/src/lib/imageRegistry";

export const maxDuration = 60;
const MAX = 3 * 1024 * 1024;
const TIPOS = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(req: Request) {
  if (!(await adminAutorizado())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const data = await req.formData().catch(() => null);
  if (!data) return NextResponse.json({ error: "No se pudo recibir la imagen" }, { status: 400 });
  const file = data.get("file");
  const productId = String(data.get("productId") || "");
  const variantIds = String(data.get("variantIds") || "").split(",").map(x => x.trim()).filter(Boolean);
  const target = String(data.get("target") || "variants");
  if (target === "reuse-general") {
    if (!productId || variantIds.length !== 1) return NextResponse.json({ error: "Seleccioná una variante válida" }, { status: 400 });
    try {
      const registry = await readRegistry(true);
      let image = registry.variants[variantIds[0]];
      if (!variantIds[0].startsWith(`${productId}-`)) return NextResponse.json({ error: "Variante inválida" }, { status: 400 });
      if (!image) {
        const sourceUrl = String(data.get("sourceUrl") || "").trim();
        if (!/^https?:\/\/[^\s]+$/i.test(sourceUrl)) return NextResponse.json({ error: "La fotografía no tiene una URL válida" }, { status: 400 });
        image = { publicId: `legacy/${variantIds[0]}`, version: 0, sourceUrl };
      }
      if (!image) return NextResponse.json({ error: "La variante no tiene una imagen administrada" }, { status: 400 });
      registry.products[productId] = image;
      const saved = await writeRegistry(registry);
      return NextResponse.json({ ok: true, registry: saved });
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "No se pudo asignar la imagen general" }, { status: 502 });
    }
  }
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Seleccioná una imagen" }, { status: 400 });
  if (!TIPOS.has(file.type)) return NextResponse.json({ error: "Usá JPG, PNG o WebP" }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "La imagen optimizada supera 3 MB" }, { status: 400 });
  if (!productId) return NextResponse.json({ error: "Producto inválido" }, { status: 400 });
  if (target !== "product" && target !== "variants") return NextResponse.json({ error: "Destino inválido" }, { status: 400 });
  if (target !== "product" && variantIds.some(id => !id.startsWith(productId + "-"))) return NextResponse.json({ error: "Variante inválida" }, { status: 400 });
  if (target !== "product" && variantIds.length === 0) return NextResponse.json({ error: "Seleccioná al menos una variante" }, { status: 400 });

  try {
    const registry = await readRegistry(true);
    const uploaded = await uploadManagedImage(file);
    const oldIds = new Set<string>();
    if (target === "product") {
      if (registry.products[productId]) oldIds.add(registry.products[productId].publicId);
      registry.products[productId] = uploaded;
    } else {
      for (const id of variantIds) {
        if (registry.variants[id]) oldIds.add(registry.variants[id].publicId);
        registry.variants[id] = uploaded;
      }
    }
    const saved = await writeRegistry(registry);
    const limpiar = [...oldIds].filter(id => id !== uploaded.publicId && !isReferenced(saved, id));
    if (limpiar.length) after(async () => {
      await Promise.allSettled(limpiar.map(id => destroyManagedImage(id)));
    });
    return NextResponse.json({ ok: true, image: uploaded, registry: saved });
  } catch (e) {
    // Si el guardado no pudo confirmarse, conservar la foto: podría estar referenciada.
    return NextResponse.json({ error: e instanceof Error ? e.message : "No se pudo guardar la imagen" }, { status: 502 });
  }
}
