import { NextResponse } from "next/server";
import Papa from "papaparse";
import { obtenerCatalogo } from "@/src/lib/catalogo";

export async function GET() {
  try {
    const { columnas, filas } = await obtenerCatalogo();
    const csvFinal = Papa.unparse(
      { fields: columnas, data: filas },
      { quotes: false, delimiter: ",", newline: "\n" },
    );

    return new NextResponse(csvFinal, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    });
  } catch (error) {
    console.error("Error cargando productos:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los productos." },
      { status: 500 },
    );
  }
}
