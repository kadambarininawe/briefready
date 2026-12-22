import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Result } from './models';
import { StorageService } from './storage.service';

const originalText =
  'Build a website with several pages, a modern style, search, copy, and a deadline.';

function result(): Result {
  return {
    items: [],
    questions: [],
    brief: {
      project: 'Website',
      style: 'To be confirmed',
      pages: 'To be confirmed',
      features: 'Search',
      content: 'To be confirmed',
      deadline: 'To be confirmed',
      definitionOfDone: 'To be confirmed',
    },
    checklist: ['Confirm pages'],
    meta: { usedAI: false, warnings: [] },
  };
}

describe('StorageService', () => {
  let storage: StorageService;

  beforeEach(() => {
    storage = new StorageService();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('saves and reloads a brief in the list', () => {
    const saved = storage.save(originalText, result());

    expect(saved).not.toBeNull();
    expect(saved?.title).toBe(originalText.slice(0, 40));
    expect(new StorageService().list()).toEqual([saved]);
  });

  it('persists edits and can open the updated brief after reloading', () => {
    const saved = storage.save(originalText, result());
    if (!saved) {
      throw new Error('Expected the brief to be saved.');
    }

    const editedResult = {
      ...saved.result,
      brief: { ...saved.result.brief, project: 'Edited project' },
      checklist: ['Edited checklist'],
      checklistChecked: [true],
    };
    const updated = storage.save(originalText, editedResult, saved.id);
    const opened = new StorageService().get(saved.id);

    expect(updated?.createdAt).toBe(saved.createdAt);
    expect(opened?.result.brief.project).toBe('Edited project');
    expect(opened?.result.checklist).toEqual(['Edited checklist']);
    expect(opened?.result.checklistChecked).toEqual([true]);
  });

  it('deletes one saved brief without removing others', () => {
    const first = storage.save('First website', result());
    const second = storage.save('Second website', result());

    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(storage.delete(first!.id)).toBe(true);
    expect(storage.list().map((brief) => brief.id)).toEqual([second!.id]);
  });

  it('clears all saved briefs', () => {
    storage.save('First website', result());
    storage.save('Second website', result());

    expect(storage.clearAll()).toBe(true);
    expect(storage.list()).toEqual([]);
  });

  it('keeps storage errors from escaping when localStorage is blocked or full', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage blocked');
    });

    expect(storage.list()).toEqual([]);
    expect(storage.get('saved-id')).toBeNull();
    expect(storage.save(originalText, result())).toBeNull();
    getItem.mockRestore();

    const saved = storage.save(originalText, result());
    if (!saved) {
      throw new Error('Expected the brief to be saved.');
    }

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage full');
    });
    expect(storage.save(originalText, result(), saved.id)).toBeNull();
    expect(storage.delete(saved.id)).toBe(false);

    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('Storage blocked');
    });
    expect(storage.clearAll()).toBe(false);
  });
});
