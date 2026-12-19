/**
 * Resumen del programa que el cliente necesita para calcular progreso e insignias.
 * Se publica como /catalogo.json en el build.
 */
export interface CatalogRoom {
  id: string;
  code: string;
  title: string;
  module: string;
  level: string;
  points: number;
  questionKeys: string[];
  flagKeys: string[];
}

export interface CatalogModule {
  id: string;
  code: string;
  title: string;
  level: string;
}

export interface CatalogLevel {
  id: string;
  code: string;
  title: string;
}

export interface Catalog {
  levels: CatalogLevel[];
  modules: CatalogModule[];
  /** En el orden recomendado del programa. */
  rooms: CatalogRoom[];
}

export const CATALOG_URL = '/catalogo.json';

let pending: Promise<Catalog> | null = null;

/** Descarga el catálogo una sola vez por página. */
export function loadCatalog(): Promise<Catalog> {
  pending ??= fetch(CATALOG_URL).then((r) => {
    if (!r.ok) throw new Error(`No se pudo cargar el catálogo (${r.status})`);
    return r.json() as Promise<Catalog>;
  });
  return pending;
}
