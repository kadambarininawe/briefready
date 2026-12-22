export type ItemLabel = 'confirmed' | 'unclear' | 'missing';

export type ItemCategory =
  | 'deliverable'
  | 'features'
  | 'pages'
  | 'style'
  | 'content'
  | 'deadline'
  | 'budget'
  | 'definition of done';

export interface Item {
  label: ItemLabel;
  category: ItemCategory;
  text: string;
  quote: string | null;
}

export interface Question {
  priority: number;
  text: string;
}

export interface BriefField {
  key: string;
  label: string;
  value: string;
  aiStatus: ItemLabel;
  confirmed: boolean; // decided by the user
}


export type Brief = BriefField[];

export interface Result {
  items: Item[];
  questions: Question[];
  brief: Brief;
  checklist: string[];
  meta: {
    usedAI: boolean;
    warnings: string[];
  };
}
