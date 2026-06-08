import { Injectable, signal, computed } from '@angular/core';
import { FormField, FormDocument, FormPage, FieldType } from '../models/form-field.model';
import { v4 as uuidv4 } from 'uuid';

@Injectable({ providedIn: 'root' })
export class FormEditorService {
  document = signal<FormDocument>({
    id: uuidv4(),
    name: 'Untitled Form',
    pages: [{ id: uuidv4(), width: 794, height: 1123 }],
    fields: [],
    createdAt: new Date()
  });

  selectedFieldId = signal<string | null>(null);
  currentPage = signal<number>(0);
  zoom = signal<number>(1);
  isDragging = signal<boolean>(false);
  dragOffset = signal<{ x: number; y: number }>({ x: 0, y: 0 });

  selectedField = computed(() => {
    const id = this.selectedFieldId();
    if (!id) return null;
    return this.document().fields.find(f => f.id === id) ?? null;
  });

  currentPageFields = computed(() =>
    this.document().fields.filter(f => f.page === this.currentPage())
  );

  addField(type: FieldType, x: number, y: number): FormField {
    const defaults: Partial<FormField> = {
      fontSize: 14,
      fontColor: '#1a1a1a',
      bgColor: 'rgba(255,255,255,0.9)',
      borderColor: '#6b7280',
    };

    const sizeMap: Record<FieldType, { w: number; h: number }> = {
      text: { w: 220, h: 40 },
      textarea: { w: 280, h: 100 },
      checkbox: { w: 24, h: 24 },
      radio: { w: 24, h: 24 },
      signature: { w: 260, h: 80 },
      image: { w: 160, h: 120 },
      date: { w: 180, h: 40 },
      number: { w: 140, h: 40 },
    };

    const field: FormField = {
      id: uuidv4(),
      type,
      label: this.defaultLabel(type),
      placeholder: type === 'text' ? 'Enter text...' : '',
      x,
      y,
      width: sizeMap[type].w,
      height: sizeMap[type].h,
      page: this.currentPage(),
      required: false,
      value: type === 'checkbox' ? false : '',
      checked: false,
      options: type === 'radio' ? ['Option 1', 'Option 2'] : [],
      ...defaults,
    };

    this.document.update(doc => ({
      ...doc,
      fields: [...doc.fields, field]
    }));

    this.selectedFieldId.set(field.id);
    return field;
  }

  private defaultLabel(type: FieldType): string {
    const map: Record<FieldType, string> = {
      text: 'Text Field',
      textarea: 'Text Area',
      checkbox: 'Checkbox',
      radio: 'Radio Group',
      signature: 'Signature',
      image: 'Image',
      date: 'Date',
      number: 'Number',
    };
    return map[type];
  }

  updateField(id: string, changes: Partial<FormField>) {
    this.document.update(doc => ({
      ...doc,
      fields: doc.fields.map(f => f.id === id ? { ...f, ...changes } : f)
    }));
  }

  deleteField(id: string) {
    this.document.update(doc => ({
      ...doc,
      fields: doc.fields.filter(f => f.id !== id)
    }));
    if (this.selectedFieldId() === id) this.selectedFieldId.set(null);
  }

  selectField(id: string | null) {
    this.selectedFieldId.set(id);
  }

  setDocumentName(name: string) {
    this.document.update(doc => ({ ...doc, name }));
  }

  addPage(width = 794, height = 1123, backgroundImage?: string) {
    const newPage: FormPage = { id: uuidv4(), width, height, backgroundImage };
    this.document.update(doc => ({ ...doc, pages: [...doc.pages, newPage] }));
    this.currentPage.set(this.document().pages.length - 1);
  }

  setCurrentPage(idx: number) {
    this.currentPage.set(idx);
    this.selectedFieldId.set(null);
  }

  resetDocument() {
    this.document.set({
      id: uuidv4(),
      name: 'Untitled Form',
      pages: [{ id: uuidv4(), width: 794, height: 1123 }],
      fields: [],
      createdAt: new Date()
    });
    this.selectedFieldId.set(null);
    this.currentPage.set(0);
  }

  loadPdfPages(pages: { width: number; height: number; backgroundImage: string }[]) {
    const formPages = pages.map(p => ({
      id: uuidv4(),
      width: p.width,
      height: p.height,
      backgroundImage: p.backgroundImage
    }));
    this.document.update(doc => ({
      ...doc,
      pages: formPages,
      fields: []
    }));
    this.currentPage.set(0);
    this.selectedFieldId.set(null);
  }
}
