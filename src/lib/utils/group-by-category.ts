/**
 * El agrupado por categorías que comparten la despensa (#176) y la lista de
 * la compra (#306): la vista reparte los items en secciones — una por
 * categoría de la familia, en SU orden (`listCategories` ya las trae
 * ordenadas por posición) — y monta «Sin categoría» al final. El servidor no
 * agrupa: trae las categorías aparte y los items con su `categoryId`.
 */

/** Lo que el util necesita de una categoría (lo trae el load). */
export interface CategoryRef {
	id: string;
	name: string;
}

/** Una sección de la vista: su clave (estado de colapsado) y su título visible. */
export interface CategorySection<T> {
	key: string;
	title: string;
	items: T[];
}

/** La clave de sección de los items sin categoría (id `null` no vale de clave). */
export const UNCATEGORIZED_KEY = 'uncategorized';

/** La clave de sección de los huérfanos: categoría borrada ENTRE consultas. */
const DELETED_KEY = 'deleted';

/**
 * Reparte los items en secciones por su categoría, en el orden de
 * `categories`. Solo aparecen las categorías CON items aquí — una sección
 * vacía solo añadiría ruido —, así que dos bloques de la misma página pueden
 * repartirse distinto (en la despensa, «En casa» y «Agotados»). Los items van
 * en el orden que trajeron, dentro de su sección: quien quiera otro orden
 * interno ordena ANTES de llamar (la lista de la compra ordena alfabético,
 * #306; la despensa ya trae alfabético del servidor).
 *
 * Con una categoría borrada ENTRE las dos consultas del load, algún item
 * puede venir con la FK aún puesta y el nombre ya a null (SetNull en vuelo):
 * no se pierde — sección extra al final, antes de «Sin categoría», con el
 * mismo título de sin categoría.
 *
 * «Sin categoría» SIEMPRE al final (issue #176). Y con la lista vacía, sin
 * secciones: no hay nada que pintar.
 */
export function groupByCategory<T extends { categoryId: string | null }>(
	items: T[],
	categories: CategoryRef[],
	uncategorizedTitle: string
): CategorySection<T>[] {
	const sections: CategorySection<T>[] = [];
	let remainingList = items;
	for (const category of categories) {
		const categoryItems = remainingList.filter((item) => item.categoryId === category.id);
		if (categoryItems.length > 0) {
			sections.push({ key: category.id, title: category.name, items: categoryItems });
			remainingList = remainingList.filter((item) => item.categoryId !== category.id);
		}
	}

	const orphans = remainingList.filter((item) => item.categoryId !== null);
	if (orphans.length > 0) {
		sections.push({ key: DELETED_KEY, title: uncategorizedTitle, items: orphans });
	}

	const uncategorized = remainingList.filter((item) => item.categoryId === null);
	if (uncategorized.length > 0) {
		sections.push({ key: UNCATEGORIZED_KEY, title: uncategorizedTitle, items: uncategorized });
	}
	return sections;
}
