"use client";

import { useState } from "react";
import manifest from "@/src/generated/imagenes-productos.json";

const locales = manifest as Record<string, { tarjeta?: string; detalle?: string }>;

function ImagenConAlternativas({ fuentes, alt }: { fuentes: string[]; alt: string }) {
  const [indice, setIndice] = useState(0);
  const actual = fuentes[indice];

  return actual ? (
    <img key={actual} src={actual} alt={alt} loading="eager"
      onError={() => setIndice(i => i === indice ? i + 1 : i)}
      className="w-full h-full object-contain p-1.5" />
  ) : (
    <span className="text-2xl" aria-label="Imagen no disponible">🛒</span>
  );
}

export default function ImagenCarrito({ src, alt }: { src?: string; alt: string }) {
  const original = String(src || "").trim();
  const local = locales[original];
  const fuentes = [...new Set([local?.tarjeta, local?.detalle, original].filter(
    (valor): valor is string => Boolean(valor)
  ))];

  return <ImagenConAlternativas key={JSON.stringify(fuentes)} fuentes={fuentes} alt={alt} />;
}
