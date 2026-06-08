import { Component, inject, Output, EventEmitter, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FormEditorService } from '../../services/form-editor.service';
import { PdfExportService } from '../../services/pdf-export.service';
import { PdfImportService } from '../../services/pdf-import.service';
import { FieldType } from '../../models/form-field.model';

@Component({
  selector: 'app-toolbar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './toolbar.component.html',
  styleUrls: ['./toolbar.component.scss']
})
export class ToolbarComponent {
  @ViewChild('pdfInput') pdfInput!: ElementRef<HTMLInputElement>;
  @Output() toolSelected = new EventEmitter<FieldType>();

  svc = inject(FormEditorService);
  exportSvc = inject(PdfExportService);
  importSvc = inject(PdfImportService);

  isExporting = false;
  isImporting = false;
  _pendingTool: FieldType | null = null;

  tools: { type: FieldType; icon: string; label: string }[] = [
    { type: 'text',      icon: 'T',  label: 'Text Field' },
    { type: 'textarea',  icon: '¶',  label: 'Text Area' },
    { type: 'number',    icon: '#',  label: 'Number' },
    { type: 'date',      icon: '📅', label: 'Date' },
    { type: 'checkbox',  icon: '☑',  label: 'Checkbox' },
    { type: 'radio',     icon: '◉',  label: 'Radio Group' },
    { type: 'signature', icon: '✍',  label: 'Signature' },
    { type: 'image',     icon: '🖼', label: 'Image' },
  ];

  get pendingTool() { return (window as any).__pendingTool as FieldType | null; }

  selectTool(type: FieldType) {
    (window as any).__pendingTool = type;
  }

  get docName() { return this.svc.document().name; }
  set docName(v: string) { this.svc.setDocumentName(v); }

  get zoom() { return Math.round(this.svc.zoom() * 100); }
  zoomIn() { this.svc.zoom.update(z => Math.min(z + 0.1, 2)); }
  zoomOut() { this.svc.zoom.update(z => Math.max(z - 0.1, 0.4)); }
  zoomReset() { this.svc.zoom.set(1); }

  get pages() { return this.svc.document().pages; }
  get currentPage() { return this.svc.currentPage(); }
  addPage() { this.svc.addPage(); }
  setPage(i: number) { this.svc.setCurrentPage(i); }

  triggerPdfImport() { this.pdfInput.nativeElement.click(); }

  async onPdfSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.isImporting = true;
    try {
      const pages = await this.importSvc.loadPdfAsImages(file);
      this.svc.loadPdfPages(pages);
      this.svc.setDocumentName(file.name.replace('.pdf', ''));
    } catch(e) {
      alert('Failed to load PDF.');
    } finally {
      this.isImporting = false;
      (event.target as HTMLInputElement).value = '';
    }
  }

  async exportPdf() {
    this.isExporting = true;
    try {
      await this.exportSvc.exportToPdf(this.svc.document());
    } catch(e) {
      console.error(e);
      alert('Export failed.');
    } finally {
      this.isExporting = false;
    }
  }

  newDocument() {
    if (confirm('Start a new document? Unsaved changes will be lost.')) {
      this.svc.resetDocument();
      (window as any).__pendingTool = null;
    }
  }
}
