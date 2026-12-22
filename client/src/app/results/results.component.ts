import { Component, input, OnDestroy, OnInit, output, signal } from '@angular/core';
import { ClipboardService } from '../clipboard.service';
import { Brief, Question } from '../models';
import { SavedResult, StorageService } from '../storage.service';
import { BriefEditorComponent } from './brief-editor.component';
import { ChecklistEditorComponent, ChecklistEntry } from './checklist-editor.component';
import { QuestionsEditorComponent } from './questions-editor.component';
import { ReviewListComponent } from './review-list.component';
import { HighlightedTextComponent } from './highlighted-text.component';

@Component({
  selector: 'app-results',
  standalone: true,
  imports: [
    BriefEditorComponent,
    ChecklistEditorComponent,
    HighlightedTextComponent,
    QuestionsEditorComponent,
    ReviewListComponent,
  ],
  templateUrl: './results.component.html',
})
export class ResultsComponent implements OnInit, OnDestroy {
  readonly result = input.required<SavedResult>();
  readonly originalText = input.required<string>();
  readonly savedId = input<string | null>(null);
  readonly storageWarning = input<string | null>(null);
  readonly startOver = output<void>();
  readonly savedChange = output<void>();
  readonly storageWarningChange = output<string | null>();

  readonly questions = signal<Question[]>([]);
  readonly brief = signal<Brief>([]);
  readonly checklist = signal<ChecklistEntry[]>([]);
  readonly copied = signal<'brief' | 'questions' | null>(null);
  readonly copyError = signal<string | null>(null);
  readonly downloadError = signal<string | null>(null);
  readonly downloadFormat = signal<'markdown' | 'json'>('markdown');

  private copiedTimeout: ReturnType<typeof setTimeout> | null = null;
  private saveTimeout: ReturnType<typeof setTimeout> | null = null;
  private currentSavedId: string | null = null;

  constructor(
    private readonly clipboard: ClipboardService,
    private readonly storage: StorageService,
  ) {}

  ngOnDestroy(): void {
    if (this.copiedTimeout) {
      clearTimeout(this.copiedTimeout);
    }
    this.flushSave();
  }

ngOnInit(): void {
  const result = this.result();
  this.currentSavedId = this.savedId();

  this.questions.set(
    result.questions.map((question) => ({ ...question })),
  );

  this.brief.set(
    Array.isArray(result.brief)
      ? result.brief.map((field) => ({ ...field }))
      : [],
  );

  this.checklist.set(
    result.checklist.map((text, id) => ({
      id,
      text,
      checked: result.checklistChecked?.[id] ?? false,
    })),
  );
}

  updateQuestions(questions: Question[]): void {
    this.questions.set(questions);
    this.scheduleSave();
  }

  updateBrief(brief: Brief): void {
    this.brief.set(brief);
    this.scheduleSave();
  }

  updateChecklist(items: ChecklistEntry[]): void {
    this.checklist.set(items);
    this.scheduleSave();
  }

  startOverAndFlush(): void {
    this.flushSave();
    this.startOver.emit();
  }

  async copyQuestions(): Promise<void> {
    const text = this.questions()
      .map((question, index) => `${index + 1}. ${question.text.trim()}`)
      .join('\n');
    await this.copy(text, 'questions');
  }

  async copyBrief(): Promise<void> {
    const text = this.brief()
      .map((f) => {
        const value = f.value.trim();
        if (!value) return `${f.label}: To be confirmed`;
        return `${f.label}: ${value}${f.confirmed ? '' : ' (unconfirmed)'}`;
      })
      .join('\n');

    await this.copy(text, 'brief');
  }

  onDownloadFormat(event: Event): void {
    const select = event.currentTarget;
    if (select instanceof HTMLSelectElement) {
      this.downloadFormat.set(select.value === 'json' ? 'json' : 'markdown');
      this.downloadError.set(null);
    }
  }

  downloadAsFile(): void {
    const result = this.editedResult();
    const format = this.downloadFormat();
    const content =
      format === 'json'
        ? JSON.stringify({ originalText: this.originalText(), result }, null, 2)
        : this.toMarkdown(result);
    const type = format === 'json' ? 'application/json' : 'text/markdown';
    const extension = format === 'json' ? 'json' : 'md';
    const filename = `${this.fileNameBase()}.${extension}`;
    let url: string | null = null;
    let link: HTMLAnchorElement | null = null;

    try {
      url = URL.createObjectURL(new Blob([content], { type }));
      link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      this.downloadError.set(null);
    } catch {
      this.downloadError.set('Could not create the download file.');
    } finally {
      link?.remove();
      if (url) {
        const objectUrl = url;
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
      }
    }
  }

  private scheduleSave(): void {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }

    this.saveTimeout = setTimeout(() => {
      this.saveTimeout = null;
      this.saveEdits();
    }, 500);
  }

  private flushSave(): void {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
      this.saveTimeout = null;
      this.saveEdits();
    }
  }

  private saveEdits(): void {
    const saved = this.storage.save(
      this.originalText(),
      this.editedResult(),
      this.currentSavedId ?? undefined,
    );
    if (!saved) {
      this.storageWarningChange.emit('This brief could not be saved on this device.');
      return;
    }

    this.currentSavedId = saved.id;
    this.savedChange.emit();
    this.storageWarningChange.emit(null);
  }

  private editedResult(): SavedResult {
    return {
      ...this.result(),
      questions: this.questions().map((question) => ({ ...question })),
      brief: this.brief().map((field) => ({ ...field })),
      checklist: this.checklist().map((item) => item.text),
      checklistChecked: this.checklist().map((item) => item.checked),
    };
  }

  private toMarkdown(result: SavedResult): string {
    const fields: Array<[string, string]> = result.brief.map((f) => [
      f.label,
      f.value.trim()
        ? `${f.value.trim()}${f.confirmed ? '' : ' (unconfirmed)'}`
        : 'To be confirmed',
    ]);
    const questions = result.questions.map((question, index) => `${index + 1}. ${question.text}`);
    const checklist = result.checklist.map(
      (item, index) => `- [${result.checklistChecked?.[index] ? 'x' : ' '}] ${item}`,
    );

    return [
      '# BriefReady draft brief',
      '',
      ...fields.map(([label, value]) => `- **${label}:** ${value}`),
      '',
      '## Questions',
      ...(questions.length ? questions : ['None']),
      '',
      '## Checklist',
      ...(checklist.length ? checklist : ['None']),
      '',
      '## Original request',
      '',
      this.originalText(),
      '',
    ].join('\n');
  }

  private fileNameBase(): string {
    const safeName = this.originalText()
      .slice(0, 40)
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[.-]+|[.-]+$/g, '');
    return safeName || 'briefready-brief';
  }

  private async copy(text: string, type: 'brief' | 'questions'): Promise<void> {
    if (this.copiedTimeout) {
      clearTimeout(this.copiedTimeout);
      this.copiedTimeout = null;
    }

    try {
      await this.clipboard.copy(text);
      this.copied.set(type);
      this.copyError.set(null);
      this.copiedTimeout = setTimeout(() => {
        this.copied.set(null);
        this.copiedTimeout = null;
      }, 1800);
    } catch {
      this.copied.set(null);
      this.copyError.set('Could not copy. Please select and copy the text manually.');
    }
  }
}
