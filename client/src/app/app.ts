
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AnalyseService } from './analyse.service';
import { Result } from './models';
import { ResultsComponent } from './results/results.component';
import { SavedBrief, StorageService } from './storage.service';

const MAX_LENGTH = 4000;
const EXAMPLE_REQUEST = 'Build a modern website quickly.';

type Theme = 'light' | 'dark';

@Component({
  selector: 'app-root',
  imports: [ResultsComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly analyseService = inject(AnalyseService);
  private readonly storageService = inject(StorageService);

  readonly pageState = signal<'input' | 'results'>('input');
  readonly requestText = signal('');
  readonly result = signal<Result | null>(null);
  readonly originalText = signal('');
  readonly isLoading = signal(false);
  readonly hasEditedInput = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly savedBriefs = signal<SavedBrief[]>([]);
  readonly savedBriefId = signal<string | null>(null);
  readonly storageWarning = signal<string | null>(null);

  // Theme state
  readonly theme = signal<Theme>('light');

  readonly isDarkMode = computed(() => this.theme() === 'dark');

  readonly isOverLimit = computed(() => this.requestText().length > MAX_LENGTH);

  readonly validationMessage = computed(() => {
    if (!this.hasEditedInput()) {
      return null;
    }
    if (this.isOverLimit()) {
      return 'Your request must be 4000 characters or fewer.';
    }
    if (!this.requestText().trim()) {
      return 'Enter a client request before analysing.';
    }
    return null;
  });

  readonly canAnalyse = computed(
    () => this.requestText().trim().length > 0 && !this.isOverLimit() && !this.isLoading(),
  );

  ngOnInit(): void {
    this.initializeTheme();
    this.refreshSavedBriefs();
  }

  // Initialize saved theme or use system preference
  private initializeTheme(): void {
    const savedTheme = localStorage.getItem('briefready-theme');

    if (savedTheme === 'light' || savedTheme === 'dark') {
      this.applyTheme(savedTheme);
      return;
    }

    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    this.applyTheme(prefersDark ? 'dark' : 'light');
  }

  // Apply theme throughout the application
  private applyTheme(theme: Theme): void {
    this.theme.set(theme);

    document.documentElement.setAttribute('data-theme', theme);

    localStorage.setItem('briefready-theme', theme);
  }

  // Switch between light and dark themes
  toggleTheme(): void {
    this.applyTheme(this.isDarkMode() ? 'light' : 'dark');
  }

  onTextInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLTextAreaElement)) {
      return;
    }

    this.requestText.set(target.value);
    this.hasEditedInput.set(true);
    this.serverError.set(null);
  }

  tryExample(event: Event): void {
    event.preventDefault();
    this.requestText.set(EXAMPLE_REQUEST);
    this.hasEditedInput.set(true);
    this.serverError.set(null);
  }

  async analyse(event: Event): Promise<void> {
    event.preventDefault();
    this.hasEditedInput.set(true);
    this.serverError.set(null);
    this.storageWarning.set(null);

    if (!this.canAnalyse()) {
      return;
    }

    const text = this.requestText();
    this.isLoading.set(true);

    try {
      const result = await firstValueFrom(this.analyseService.analyse(text));
      const saved = this.storageService.save(text, result);
      this.savedBriefId.set(saved?.id ?? null);
      this.storageWarning.set(saved ? null : 'This analysis could not be saved on this device.');
      this.refreshSavedBriefs();
      this.result.set(result);
      this.originalText.set(text);
      this.pageState.set('results');
    } catch {
      this.serverError.set(
        'We could not analyse your request. Check your connection or try again shortly.',
      );
    } finally {
      this.isLoading.set(false);
    }
  }

  startOver(): void {
    this.requestText.set('');
    this.result.set(null);
    this.originalText.set('');
    this.hasEditedInput.set(false);
    this.serverError.set(null);
    this.savedBriefId.set(null);
    this.pageState.set('input');
  }

  refreshSavedBriefs(): void {
    this.savedBriefs.set(this.storageService.list());
  }

  openSaved(id: string): void {
    const saved = this.storageService.get(id);
    if (!saved) {
      this.storageWarning.set('This saved brief is no longer available on this device.');
      this.refreshSavedBriefs();
      return;
    }

    this.requestText.set(saved.originalText);
    this.originalText.set(saved.originalText);
    this.result.set(saved.result);
    this.savedBriefId.set(saved.id);
    this.storageWarning.set(null);
    this.hasEditedInput.set(false);
    this.pageState.set('results');
  }

  deleteSaved(id: string): void {
    if (!this.storageService.delete(id)) {
      this.storageWarning.set('This saved brief could not be deleted.');
      return;
    }

    this.storageWarning.set(null);
    this.refreshSavedBriefs();
  }

  clearSavedBriefs(): void {
    if (!this.savedBriefs().length || !window.confirm('Clear all saved briefs from this device?')) {
      return;
    }

    if (!this.storageService.clearAll()) {
      this.storageWarning.set('Saved briefs could not be cleared from this device.');
      return;
    }

    this.storageWarning.set(null);
    this.refreshSavedBriefs();
  }

  formatSavedDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleDateString();
  }
}
