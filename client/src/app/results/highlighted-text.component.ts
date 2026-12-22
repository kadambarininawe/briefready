
import { Component, computed, input } from '@angular/core';
import { Item } from '../models';

type HighlightLabel = 'confirmed' | 'unclear';

interface HighlightRange {
  start: number;
  end: number;
  label: HighlightLabel;
  category: string;
}

interface TextSegment {
  text: string;
  label?: HighlightLabel;
  title?: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findRanges(originalText: string, items: Item[]): HighlightRange[] {
  const ranges: HighlightRange[] = [];

  for (const item of items) {
    if (
      (item.label !== 'confirmed' && item.label !== 'unclear') ||
      typeof item.quote !== 'string' ||
      !item.quote.trim()
    ) {
      continue;
    }

    const pattern = item.quote
      .trim()
      .split(/\s+/)
      .map(escapeRegExp)
      .join('\\s+');
    const matcher = new RegExp(pattern, 'giu');
    let match: RegExpExecArray | null;

    while ((match = matcher.exec(originalText)) !== null) {
      ranges.push({
        start: match.index,
        end: match.index + match[0].length,
        label: item.label,
        category: item.category,
      });
    }
  }

  ranges.sort(
    (left, right) =>
      left.start - right.start ||
      right.end - right.start - (left.end - left.start) ||
      (left.label === 'confirmed' ? -1 : 1),
  );

  const nonOverlapping: HighlightRange[] = [];
  for (const range of ranges) {
    const previous = nonOverlapping[nonOverlapping.length - 1];
    if (!previous || range.start >= previous.end) {
      nonOverlapping.push(range);
    }
  }

  return nonOverlapping;
}

@Component({
  selector: 'app-highlighted-text',
  standalone: true,
  host: {
    class: 'block whitespace-pre-wrap break-words text-lg leading-9 text-[var(--text-primary)]',
  },
  template: `
    @for (segment of segments(); track $index) {
      @if (segment.label === 'confirmed') {
        <mark
          class="rounded-md bg-emerald-200 px-1 py-0.5 font-semibold text-emerald-950"
          [attr.title]="segment.title"
        >{{ segment.text }}</mark>
      } @else if (segment.label === 'unclear') {
        <mark
          class="rounded-md bg-amber-200 px-1 py-0.5 font-semibold text-amber-950"
          [attr.title]="segment.title"
        >{{ segment.text }}</mark>
      } @else {
        <ng-container>{{ segment.text }}</ng-container>
      }
    }
  `,
})
export class HighlightedTextComponent {
  readonly originalText = input.required<string>();
  readonly items = input.required<Item[]>();

  readonly segments = computed(() => {
    const originalText = this.originalText();
    const ranges = findRanges(originalText, this.items());
    const segments: TextSegment[] = [];
    let cursor = 0;

    for (const range of ranges) {
      if (cursor < range.start) {
        segments.push({ text: originalText.slice(cursor, range.start) });
      }

      segments.push({
        text: originalText.slice(range.start, range.end),
        label: range.label,
        title: `${range.label === 'confirmed' ? 'Confirmed' : 'Unclear'}: ${range.category}`,
      });

      cursor = range.end;
    }

    if (cursor < originalText.length || segments.length === 0) {
      segments.push({ text: originalText.slice(cursor) });
    }

    return segments;
  });
}
