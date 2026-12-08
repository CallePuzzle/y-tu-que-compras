import { describe, expect, it } from 'vitest';
import { groupByCategory, UNCATEGORIZED_KEY } from './group-by-category.js';

describe('groupByCategory (#176 despensa, #306 lista)', () => {
	const lacteos = { id: 'cat-lacteos', name: 'Lácteos' };
	const limpieza = { id: 'cat-limpieza', name: 'Limpieza' };
	const categories = [lacteos, limpieza];

	const item = (id: string, categoryId: string | null) => ({ id, name: `Item ${id}`, categoryId });

	it('reparte los items en secciones, en el orden de las categorías', () => {
		const sections = groupByCategory(
			[item('b', limpieza.id), item('a', lacteos.id)],
			categories,
			'Sin categoría'
		);
		expect(sections.map((s) => [s.key, s.title])).toEqual([
			['cat-lacteos', 'Lácteos'],
			['cat-limpieza', 'Limpieza']
		]);
		// Los items van en el orden que trajeron, dentro de su sección.
		expect(sections[0].items.map((i) => i.id)).toEqual(['a']);
		expect(sections[1].items.map((i) => i.id)).toEqual(['b']);
	});

	it('una categoría sin items no encabeza ninguna sección', () => {
		const sections = groupByCategory([item('a', lacteos.id)], categories, 'Sin categoría');
		expect(sections.map((s) => s.key)).toEqual(['cat-lacteos']);
	});

	it('«Sin categoría» SIEMPRE al final, aunque venga primera', () => {
		const sections = groupByCategory(
			[item('a', null), item('b', lacteos.id)],
			categories,
			'Sin categoría'
		);
		expect(sections.map((s) => s.key)).toEqual(['cat-lacteos', UNCATEGORIZED_KEY]);
		expect(sections[1].title).toBe('Sin categoría');
		expect(sections[1].items.map((i) => i.id)).toEqual(['a']);
	});

	it('los huérfanos (categoría borrada entre consultas) van antes de «Sin categoría»', () => {
		const sections = groupByCategory(
			[item('a', 'cat-borrada'), item('b', null)],
			categories,
			'Sin categoría'
		);
		expect(sections.map((s) => s.key)).toEqual(['deleted', UNCATEGORIZED_KEY]);
		// El mismo título que «Sin categoría»: para el usuario es lo mismo.
		expect(sections[0].title).toBe('Sin categoría');
	});

	it('sin categorías en la familia, todo cae en «Sin categoría» (o no hay secciones)', () => {
		expect(groupByCategory([item('a', null)], [], 'Sin categoría').map((s) => s.key)).toEqual([
			UNCATEGORIZED_KEY
		]);
		expect(groupByCategory([], categories, 'Sin categoría')).toEqual([]);
	});

	it('no muta la lista de entrada', () => {
		const items = [item('a', lacteos.id), item('b', null)];
		groupByCategory(items, categories, 'Sin categoría');
		expect(items.map((i) => i.id)).toEqual(['a', 'b']);
	});
});
