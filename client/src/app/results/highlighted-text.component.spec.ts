import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Item } from '../models';
import { HighlightedTextComponent } from './highlighted-text.component';

function item(
  label: Item['label'],
  category: Item['category'],
  quote: string | null,
): Item {
  return { label, category, text: category, quote };
}

describe('HighlightedTextComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HighlightedTextComponent] });
  });

  it('leaves text and line breaks unchanged when there are no quotes', () => {
    const originalText = 'First line\nSecond line';
    const fixture = TestBed.createComponent(HighlightedTextComponent);
    fixture.componentRef.setInput('originalText', originalText);
    fixture.componentRef.setInput('items', [item('missing', 'pages', null)]);
    fixture.detectChanges();

    expect(fixture.componentInstance.segments().map((segment) => segment.text).join('')).toBe(
      originalText,
    );
    expect(fixture.nativeElement.querySelectorAll('mark')).toHaveLength(0);
  });

  it('highlights a case-insensitive quote while matching whitespace runs', () => {
    const fixture = TestBed.createComponent(HighlightedTextComponent);
    const originalText = 'Deliver by  \nFriday, please.';
    fixture.componentRef.setInput('originalText', originalText);
    fixture.componentRef.setInput(
      'items',
      [item('confirmed', 'deadline', 'BY  friday')],
    );
    fixture.detectChanges();

    const mark = fixture.nativeElement.querySelector('mark');
    expect(mark.textContent).toBe('by  \nFriday');
    expect(mark.getAttribute('title')).toBe('Confirmed: deadline');
    expect(mark.classList.contains('bg-emerald-200')).toBe(true);
    expect(fixture.nativeElement.textContent).toBe(originalText);
  });

  it('highlights two quotes with their respective styles and preserves all text', () => {
    const originalText = 'Build a modern website quickly.';
    const fixture = TestBed.createComponent(HighlightedTextComponent);
    fixture.componentRef.setInput('originalText', originalText);
    fixture.componentRef.setInput('items', [
      item('unclear', 'style', 'modern'),
      item('confirmed', 'deliverable', 'website'),
    ]);
    fixture.detectChanges();

    const marks = [...fixture.nativeElement.querySelectorAll('mark')];
    expect(marks.map((mark) => mark.textContent)).toEqual(['modern', 'website']);
    expect(marks[0].getAttribute('title')).toBe('Unclear: style');
    expect(marks[1].getAttribute('title')).toBe('Confirmed: deliverable');
    expect(marks[0].classList.contains('bg-amber-200')).toBe(true);
    expect(marks[1].classList.contains('bg-emerald-200')).toBe(true);
    expect(fixture.nativeElement.textContent).toBe(originalText);
  });

  it('uses only one mark for overlapping quotes and does not duplicate text', () => {
    const originalText = 'The deadline is next week.';
    const fixture = TestBed.createComponent(HighlightedTextComponent);
    fixture.componentRef.setInput('originalText', originalText);
    fixture.componentRef.setInput('items', [
      item('confirmed', 'deadline', 'deadline is next week'),
      item('unclear', 'deadline', 'next week'),
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('mark')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toBe(originalText);
  });

  it('skips quotes that are not found', () => {
    const originalText = 'No due date was provided.';
    const fixture = TestBed.createComponent(HighlightedTextComponent);
    fixture.componentRef.setInput('originalText', originalText);
    fixture.componentRef.setInput('items', [item('confirmed', 'deadline', 'next Friday')]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('mark')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toBe(originalText);
  });

  it('renders script-like user text as text, not markup', () => {
    const originalText = '<script>alert(1)</script>';
    const fixture = TestBed.createComponent(HighlightedTextComponent);
    fixture.componentRef.setInput('originalText', originalText);
    fixture.componentRef.setInput('items', [item('confirmed', 'features', '<script>')]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('script')).toBeNull();
    expect(fixture.nativeElement.textContent).toBe(originalText);
    expect(fixture.nativeElement.querySelector('mark').textContent).toBe('<script>');
  });
});
