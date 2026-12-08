import { beforeEach, describe, expect, it } from 'vitest';

import {
	createSectionCollapse,
	LIST_COLLAPSED_STORAGE_KEY,
	PANTRY_COLLAPSED_STORAGE_KEY,
	readCollapsedKeys
} from './section-collapse.js';

// La despensa y la lista comparten el mecanismo (#209 y #306); cada una con
// su clave de storage. Los tests de la clave de despensa apuntalan también
// los e2e, que leen `pantry-collapsed-v1` literal del localStorage.
describe.each([
	['despensa', PANTRY_COLLAPSED_STORAGE_KEY],
	['lista', LIST_COLLAPSED_STORAGE_KEY]
])('readCollapsedKeys (%s)', (_, storageKey) => {
	beforeEach(() => {
		localStorage.removeItem(storageKey);
	});

	it('sin clave guardada no hay secciones colapsadas', () => {
		expect(readCollapsedKeys(storageKey).size).toBe(0);
	});

	it('lee las claves guardadas y las ignora no-string', () => {
		localStorage.setItem(storageKey, JSON.stringify(['casa-1', 'fuera-2', 3]));
		expect(readCollapsedKeys(storageKey)).toEqual(new Set(['casa-1', 'fuera-2']));
	});

	it('un JSON corrupto se trata como ausente (no revienta la página)', () => {
		localStorage.setItem(storageKey, '{not-json');
		expect(readCollapsedKeys(storageKey).size).toBe(0);
	});

	it('una forma inesperada (no array) también', () => {
		localStorage.setItem(storageKey, JSON.stringify({ 'casa-1': true }));
		expect(readCollapsedKeys(storageKey).size).toBe(0);
	});
});

describe.each([
	['despensa', PANTRY_COLLAPSED_STORAGE_KEY],
	['lista', LIST_COLLAPSED_STORAGE_KEY]
])('createSectionCollapse (%s)', (_, storageKey) => {
	beforeEach(() => {
		localStorage.removeItem(storageKey);
	});

	it('por defecto todo expandido; alternar colapsa y persiste', () => {
		const state = createSectionCollapse(storageKey);
		expect(state.isCollapsed('casa-1')).toBe(false);

		state.toggle('casa-1');
		expect(state.isCollapsed('casa-1')).toBe(true);
		expect(state.isCollapsed('fuera-1')).toBe(false);
		expect(JSON.parse(localStorage.getItem(storageKey) ?? 'null')).toEqual(['casa-1']);

		// Una instancia nueva (una recarga) retoma el estado guardado.
		expect(createSectionCollapse(storageKey).isCollapsed('casa-1')).toBe(true);
	});

	it('des-colapsar retira la clave y vacía el storage al no quedar ninguna', () => {
		localStorage.setItem(storageKey, JSON.stringify(['casa-1', 'fuera-1']));
		const state = createSectionCollapse(storageKey);

		state.toggle('casa-1');
		expect(state.isCollapsed('casa-1')).toBe(false);
		expect(state.isCollapsed('fuera-1')).toBe(true);
		expect(JSON.parse(localStorage.getItem(storageKey) ?? 'null')).toEqual(['fuera-1']);

		state.toggle('fuera-1');
		expect(JSON.parse(localStorage.getItem(storageKey) ?? 'null')).toEqual([]);
	});

	it('cada clave de storage vive aparte: colapsar en una no toca la otra', () => {
		localStorage.setItem(PANTRY_COLLAPSED_STORAGE_KEY, JSON.stringify(['casa-1']));
		const pantry = createSectionCollapse(PANTRY_COLLAPSED_STORAGE_KEY);
		const list = createSectionCollapse(LIST_COLLAPSED_STORAGE_KEY);

		list.toggle('pending-1');
		expect(pantry.isCollapsed('casa-1')).toBe(true);
		expect(list.isCollapsed('casa-1')).toBe(false);
		expect(JSON.parse(localStorage.getItem(PANTRY_COLLAPSED_STORAGE_KEY) ?? 'null')).toEqual([
			'casa-1'
		]);
		expect(JSON.parse(localStorage.getItem(LIST_COLLAPSED_STORAGE_KEY) ?? 'null')).toEqual([
			'pending-1'
		]);
	});
});
