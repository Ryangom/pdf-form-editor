import { Component, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToolbarComponent } from './components/toolbar/toolbar.component';
import { CanvasComponent } from './components/canvas/canvas.component';
import { PropertiesPanelComponent } from './components/properties-panel/properties-panel.component';
import { FormEditorService } from './services/form-editor.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, ToolbarComponent, CanvasComponent, PropertiesPanelComponent],
  template: `
    <div class="app-layout">
      <app-toolbar (toolSelected)="onToolSelected($event)"></app-toolbar>
      <div class="app-body">
        <app-canvas></app-canvas>
        <app-properties-panel></app-properties-panel>
      </div>
    </div>
  `,
  styles: [`
    .app-layout {
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
    }
    .app-body {
      display: flex;
      flex: 1;
      overflow: hidden;
    }
  `]
})
export class AppComponent {
  svc = inject(FormEditorService);

  onToolSelected(type: string) {
    (window as any).__pendingTool = type;
  }
}
