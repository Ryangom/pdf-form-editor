import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FormEditorService } from '../../services/form-editor.service';

@Component({
  selector: 'app-properties-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './properties-panel.component.html',
  styleUrls: ['./properties-panel.component.scss']
})
export class PropertiesPanelComponent {
  svc = inject(FormEditorService);

  get field() { return this.svc.selectedField(); }

  update(key: string, value: any) {
    if (!this.field) return;
    this.svc.updateField(this.field.id, { [key]: value });
  }

  get optionsText(): string {
    return (this.field?.options || []).join('\n');
  }

  set optionsText(v: string) {
    if (!this.field) return;
    this.svc.updateField(this.field.id, { options: v.split('\n').map(s => s.trim()).filter(Boolean) });
  }

  getVal(e: Event): string { return (e.target as HTMLInputElement).value; }
  getChecked(e: Event): boolean { return (e.target as HTMLInputElement).checked; }
  updateX(v: string) { this.update('x', parseFloat(v) || 0); }
  updateY(v: string) { this.update('y', parseFloat(v) || 0); }
  updateW(v: string) { this.update('width', parseFloat(v) || 40); }
  updateH(v: string) { this.update('height', parseFloat(v) || 20); }
}
