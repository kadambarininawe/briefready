import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClipboardService } from '../clipboard.service';
import { Result } from '../models';
import { StorageService } from '../storage.service';
import { ResultsComponent } from './results.component';

function result(): Result {
  return {
    items: [],
    questions: [{ priority: 1, text: 'Which pages?' }],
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

describe('ResultsComponent saved edits', () => {
  let storage: StorageService;

  beforeEach(() => {
    window.localStorage.clear();
    storage = new StorageService();
    TestBed.configureTestingModule({
      imports: [ResultsComponent],
      providers: [
        {
          provide: ClipboardService,
          useValue: { copy: vi.fn().mockResolvedValue(undefined) },
        },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it('debounces edits and restores checklist completion state', () => {
    vi.useFakeTimers();
    const saved = storage.save('Build a website', {
      ...result(),
      checklistChecked: [true],
    });
    if (!saved) {
      throw new Error('Expected the brief to be saved.');
    }

    const fixture = TestBed.createComponent(ResultsComponent);
    fixture.componentRef.setInput('result', saved.result);
    fixture.componentRef.setInput('originalText', saved.originalText);
    fixture.componentRef.setInput('savedId', saved.id);
    fixture.detectChanges();

    expect(fixture.componentInstance.checklist()[0].checked).toBe(true);

    fixture.componentInstance.updateBrief({
      ...saved.result.brief,
      project: 'Edited website',
    });
    vi.advanceTimersByTime(499);
    expect(storage.get(saved.id)?.result.brief.project).toBe('Website');

    vi.advanceTimersByTime(1);
    const updated = storage.get(saved.id);
    expect(updated?.result.brief.project).toBe('Edited website');
    expect(updated?.result.checklistChecked).toEqual([true]);
    expect(updated?.createdAt).toBe(saved.createdAt);
    fixture.destroy();
  });

  it('flushes pending edits before starting over', () => {
    vi.useFakeTimers();
    const saved = storage.save('Build a website', result());
    if (!saved) {
      throw new Error('Expected the brief to be saved.');
    }

    const fixture = TestBed.createComponent(ResultsComponent);
    fixture.componentRef.setInput('result', saved.result);
    fixture.componentRef.setInput('originalText', saved.originalText);
    fixture.componentRef.setInput('savedId', saved.id);
    fixture.detectChanges();

    fixture.componentInstance.updateQuestions([{ priority: 1, text: 'Edited question' }]);
    fixture.componentInstance.startOverAndFlush();

    expect(storage.get(saved.id)?.result.questions[0].text).toBe('Edited question');
    fixture.destroy();
  });
});
