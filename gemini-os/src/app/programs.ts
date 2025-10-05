import { Type } from '@angular/core';
import { Test } from './test/test';
import { TextEditor } from './text-editor/text-editor';
import { ThreeViewerComponent } from './three-viewer/three-viewer';
import { Desktop } from './desktop/desktop';

export interface Program {
  programId: string;
  name: string;
  component: Type<any>;
  defaultWidth?: number;
  defaultHeight?: number;
  icon: string;
}

export const PROGRAMS: Program[] = [
  {
    programId: 'text-editor',
    name: 'Text Editor',
    component: TextEditor,
    defaultWidth: 400,
    defaultHeight: 600,
    icon: 'text.png',
  },
  {
    programId: 'three-viewer',
    name: 'PhishScape',
    component: ThreeViewerComponent,
    defaultWidth: 1500,
    defaultHeight: 1000,
    icon: 'phishscape.png',
  },
];
