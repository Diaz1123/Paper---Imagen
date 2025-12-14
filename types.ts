export type ImageResolution = '1K' | '2K' | '4K';

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
}

export interface ProcessingState {
  status: 'idle' | 'parsing' | 'analyzing' | 'generating' | 'completed' | 'error';
  message?: string;
}

// Augment window for external libraries
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    pdfjsLib: any;
    mammoth: any;
  }
}