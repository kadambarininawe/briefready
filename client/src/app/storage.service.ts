import { Injectable } from '@angular/core';
import { Result } from './models';

const STORAGE_KEY = 'briefready.saved';

export interface SavedResult extends Result {
  checklistChecked?: boolean[];
}

export interface SavedBrief {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  originalText: string;
  result: SavedResult;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSavedBrief(value: unknown): value is SavedBrief {
  if (!isRecord(value) || !isRecord(value['result'])) {
    return false;
  }

  const result = value['result'];
  const brief = result['brief'];
  const meta = result['meta'];

  return (
    typeof value['id'] === 'string' &&
    typeof value['title'] === 'string' &&
    typeof value['createdAt'] === 'string' &&
    typeof value['updatedAt'] === 'string' &&
    typeof value['originalText'] === 'string' &&
    Array.isArray(result['items']) &&
    Array.isArray(result['questions']) &&
    Array.isArray(result['checklist']) &&
    (result['checklistChecked'] === undefined ||
      (Array.isArray(result['checklistChecked']) &&
        result['checklistChecked'].every((checked) => typeof checked === 'boolean'))) &&
    Array.isArray(brief) &&    isRecord(meta) &&
    typeof meta['usedAI'] === 'boolean' &&
    Array.isArray(meta['warnings'])
  );
}

@Injectable({ providedIn: 'root' })
export class StorageService {
  list(): SavedBrief[] {
    try {
      return this.parseRecords(window.localStorage.getItem(STORAGE_KEY)).sort((left, right) =>
        right.updatedAt.localeCompare(left.updatedAt),
      );
    } catch {
      return [];
    }
  }

  get(id: string): SavedBrief | null {
    return this.list().find((brief) => brief.id === id) ?? null;
  }

  save(originalText: string, result: SavedResult, id?: string): SavedBrief | null {
    try {
      const current = this.parseRecords(window.localStorage.getItem(STORAGE_KEY));
      const existing = id ? current.find((brief) => brief.id === id) : undefined;
      const now = new Date().toISOString();
      const brief: SavedBrief = {
        id: existing?.id ?? id ?? this.createId(),
        title: originalText.slice(0, 40),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        originalText,
        result: this.copyResult(result),
      };
      const updated = [brief, ...current.filter((entry) => entry.id !== brief.id)];

      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return brief;
    } catch {
      return null;
    }
  }

  delete(id: string): boolean {
    try {
      const current = this.parseRecords(window.localStorage.getItem(STORAGE_KEY));
      if (!current.some((brief) => brief.id === id)) {
        return false;
      }

      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(current.filter((brief) => brief.id !== id)),
      );
      return true;
    } catch {
      return false;
    }
  }

  clearAll(): boolean {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  }

  private parseRecords(raw: string | null): SavedBrief[] {
    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isSavedBrief) : [];
  }

  private copyResult(result: SavedResult): SavedResult {
    return {
      ...result,
      items: result.items.map((item) => ({ ...item })),
      questions: result.questions.map((question) => ({ ...question })),
      brief: result.brief.map((field) => ({ ...field })),
      checklist: [...result.checklist],
      checklistChecked: result.checklistChecked ? [...result.checklistChecked] : undefined,
      meta: { ...result.meta, warnings: [...result.meta.warnings] },
    };
  }

  private createId(): string {
    return (
      globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
    );
  }
}
