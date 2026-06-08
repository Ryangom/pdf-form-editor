import { Component, inject, HostListener, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormEditorService } from '../../services/form-editor.service';
import { FieldOverlayComponent } from '../field-overlay/field-overlay.component';
import { SignatureModalComponent } from '../signature-modal/signature-modal.component';
import { FormField } from '../../models/form-field.model';

@Component({
  selector: 'app-canvas',
  standalone: true,
  imports: [CommonModule, FieldOverlayComponent, SignatureModalComponent],
  templateUrl: './canvas.component.html',
  styleUrls: ['./canvas.component.scss']
})
export class CanvasComponent {
  @ViewChild('imageInput') imageInput!: ElementRef<HTMLInputElement>;

  svc = inject(FormEditorService);
  showSignatureModal = false;
  activeSignatureField: FormField | null = null;
  pendingImageFieldId: string | null = null;

  get page() { return this.svc.document().pages[this.svc.currentPage()]; }
  get fields() { return this.svc.currentPageFields(); }
  get zoom() { return this.svc.zoom(); }
  get canvasWidth() { return this.page?.width * this.zoom || 794; }
  get canvasHeight() { return this.page?.height * this.zoom || 1123; }

  // Toolbar component sets pending tool via service reference hack
  // We listen on keydown globally to cancel
  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      this.clearPendingTool();
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && this.svc.selectedFieldId()) {
      const tag = (document.activeElement as HTMLElement)?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
        this.svc.deleteField(this.svc.selectedFieldId()!);
      }
    }
  }

  private clearPendingTool() {
    // access toolbar via shared state - using a global
    (window as any).__pendingTool = null;
  }

  onCanvasClick(e: MouseEvent) {
    const tool = (window as any).__pendingTool;
    if (tool) {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = (e.clientX - rect.left) / this.zoom;
      const y = (e.clientY - rect.top) / this.zoom;
      this.svc.addField(tool, x, y);
      (window as any).__pendingTool = null;
      return;
    }
    this.svc.selectField(null);
  }

  openSignature(field: FormField) {
    this.activeSignatureField = field;
    this.showSignatureModal = true;
  }

  onSignatureSaved(data: string) {
    if (this.activeSignatureField) {
      this.svc.updateField(this.activeSignatureField.id, { signatureData: data });
    }
    this.showSignatureModal = false;
    this.activeSignatureField = null;
  }

  onSignatureCancelled() {
    this.showSignatureModal = false;
    this.activeSignatureField = null;
  }

  openImagePicker(field: FormField) {
    this.pendingImageFieldId = field.id;
    this.imageInput.nativeElement.click();
  }

  onImageSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file || !this.pendingImageFieldId) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      this.svc.updateField(this.pendingImageFieldId!, { imageData: e.target?.result as string });
      this.pendingImageFieldId = null;
    };
    reader.readAsDataURL(file);
    (event.target as HTMLInputElement).value = '';
  }
}
