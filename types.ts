export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string; // Base64 image if the model generated one or user uploaded one contextually
  isImageGeneration?: boolean;
}

export interface GeneratedImage {
  id: string;
  url: string; // Base64 data URL
  styleName: string;
  prompt: string;
}

export enum AppState {
  UPLOAD = 'UPLOAD',
  DESIGN = 'DESIGN',
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}
