import {
  Component, inject, Input, Output, EventEmitter,
  ElementRef, ViewChild, HostListener, OnInit, AfterViewInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FormField } from '../../models/form-field.model';
import { FormEditorService } from '../../services/form-editor.service';

@Component({
  selector: 'app-field-overlay',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './field-overlay.component.html',
  styleUrls: ['./field-overlay.component.scss']
})
export class FieldOverlayComponent {
  @Input() field!: FormField;
  @Input() zoom = 1;
  @Output() openSignature = new EventEmitter<FormField>();
  @Output() openImagePicker = new EventEmitter<FormField>();

  svc = inject(FormEditorService);

  private dragging = false;
  private resizing = false;
  private startX = 0;
  private startY = 0;
  private startField = { x: 0, y: 0, w: 0, h: 0 };

  get isSelected() { return this.svc.selectedFieldId() === this.field.id; }

  get style() {
    return {
      left: `${this.field.x * this.zoom}px`,
      top: `${this.field.y * this.zoom}px`,
      width: `${this.field.width * this.zoom}px`,
      height: `${this.field.height * this.zoom}px`,
    };
  }

  select(e: MouseEvent) {
    e.stopPropagation();
    this.svc.selectField(this.field.id);
  }

  onMouseDown(e: MouseEvent) {
    if ((e.target as HTMLElement).classList.contains('resize-handle')) return;
    e.preventDefault();
    e.stopPropagation();
    this.svc.selectField(this.field.id);
    this.dragging = true;
    this.startX = e.clientX;
    this.startY = e.clientY;
    this.startField = { x: this.field.x, y: this.field.y, w: this.field.width, h: this.field.height };
  }

  onResizeMouseDown(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    this.resizing = true;
    this.startX = e.clientX;
    this.startY = e.clientY;
    this.startField = { x: this.field.x, y: this.field.y, w: this.field.width, h: this.field.height };
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(e: MouseEvent) {
    if (this.dragging) {
      const dx = (e.clientX - this.startX) / this.zoom;
      const dy = (e.clientY - this.startY) / this.zoom;
      this.svc.updateField(this.field.id, {
        x: Math.max(0, this.startField.x + dx),
        y: Math.max(0, this.startField.y + dy),
      });
    }
    if (this.resizing) {
      const dx = (e.clientX - this.startX) / this.zoom;
      const dy = (e.clientY - this.startY) / this.zoom;
      this.svc.updateField(this.field.id, {
        width: Math.max(40, this.startField.w + dx),
        height: Math.max(20, this.startField.h + dy),
      });
    }
  }

  @HostListener('document:mouseup')
  onMouseUp() {
    this.dragging = false;
    this.resizing = false;
  }

  getInputVal(e: Event): string { return (e.target as HTMLInputElement).value; }

  onCheckChange(e: Event) {
    const checked = (e.target as HTMLInputElement).checked;
    this.svc.updateField(this.field.id, { checked, value: checked });
  }

  onValueChange(v: any) {
    this.svc.updateField(this.field.id, { value: v });
  }

  deleteField(e: MouseEvent) {
    e.stopPropagation();
    this.svc.deleteField(this.field.id);
  }

  clickSignature(e: MouseEvent) {
    e.stopPropagation();
    this.svc.selectField(this.field.id);
    this.openSignature.emit(this.field);
  }

  clickImage(e: MouseEvent) {
    e.stopPropagation();
    this.svc.selectField(this.field.id);
    this.openImagePicker.emit(this.field);
  }
}
