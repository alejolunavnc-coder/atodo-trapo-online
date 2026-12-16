"use client";

import DesktopHome from "@/src/components/desktop/DesktopHome";
import MobileHome from "@/src/components/mobile/MobileHome";
import type { Producto } from "@/src/types/producto";

export default function CatalogoHome({ productos }: { productos: Producto[] }) {
  return (
    <>
      <div className="hidden lg:block">
        <DesktopHome productos={productos} />
      </div>
      <div className="block lg:hidden">
        <MobileHome productosIniciales={productos} />
      </div>
    </>
  );
}
