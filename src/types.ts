/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type BannerFormat = "1:1" | "4:5" | "16:9";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface SourceFile {
  id: string;
  name: string;
  type: string;
  data: string; // Base64 for images
  url?: string;
  content?: string; // Text content for txt/md/scraped urls
  enabled: boolean;
}

export interface SlideState {
  slideId: number;
  format: BannerFormat;
  htmlCode: string;
  chatHistory: ChatMessage[];
  localSources: SourceFile[];
  history: string[];
  future: string[];
}

export interface AppState {
  slides: SlideState[];
  activeSlideId: number;
  globalSources: SourceFile[];
  apiKey: string;
  inspectorMode: boolean;
  selectedElement?: {
    id: string;
    tag: string;
  };
}
