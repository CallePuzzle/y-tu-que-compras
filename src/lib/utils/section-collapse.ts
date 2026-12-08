import { SvelteSet } from 'svelte/reactivity';

// El colapsado de secciones por categoría (#209 en la despensa, #306 en la
// lista de la compra): cada página guarda SU conjunto de claves colapsadas
// en localStorage bajo SU clave de storage, y el estado sobrevive a
// recargas y navegaciones. El valor es el array de claves colapsadas
// (`casa-<categoryId>`, `pending-<categoryId>`…); las que no están se leen
// expandidas — por defecto TODO se expande, la vista de hoy.
export const PANTRY_COLLAPSED_STORAGE_KEY = 'pantry-collapsed-v1';
export const LIST_COLLAPSED_STORAGE_KEY = 'list-collapsed-v1';

/**
 * Lee las claves de sección colapsadas del storage indicado. Sin
 * `localStorage` (SSR y primeros renders) o con JSON corrupto/con otra
 * forma, conjunto vacío: se pinta todo expandido en vez de reventar (patrón
 * de `getTourState`).
 */
export function readCollapsedKeys(storageKey: string): Set<string> {
	if (typeof localStorage === 'undefined') return new Set();
	const raw = localStorage.getItem(storageKey);
	if (!raw) return new Set();
	try {
		const parsed: unknown = JSON.parse(raw);
		if (!Array.isArray(parsed)) return new Set();
		return new Set(parsed.filter((key): key is string => typeof key === 'string'));
	} catch {
		return new Set();
	}
}

/** Guarda las claves colapsadas. Sin `localStorage` (SSR), no-op. */
function writeCollapsedKeys(storageKey: string, keys: Set<string>) {
	if (typeof localStorage === 'undefined') return;
	localStorage.setItem(storageKey, JSON.stringify([...keys]));
}

/**
 * El estado de colapsado de las secciones de una página (#209 y #306): un
 * `SvelteSet` de claves que el render consulta por sección y que persiste en
 * localStorage — bajo la `storageKey` de la página — en cada alternancia.
 * `SvelteSet` y no `$state(new Set())` por lo mismo que `SvelteMap` en las
 * páginas: el deep-proxy de `$state` no cubre colecciones y sus mutaciones
 * no repintarían nada.
 */
export function createSectionCollapse(storageKey: string) {
	const collapsed = new SvelteSet(readCollapsedKeys(storageKey));

	/** Alterna UNA sección y persiste el conjunto entero. */
	function toggle(key: string) {
		if (collapsed.has(key)) {
			collapsed.delete(key);
		} else {
			collapsed.add(key);
		}
		writeCollapsedKeys(storageKey, collapsed);
	}

	return {
		collapsed,
		toggle,
		/** ¿Está colapsada esta sección? Reactivo: el render la consulta en cada repintado. */
		isCollapsed: (key: string) => collapsed.has(key)
	};
}
