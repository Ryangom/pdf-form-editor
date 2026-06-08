import { Injectable } from '@angular/core';
import { PDFDocument, rgb, StandardFonts, PDFPage } from 'pdf-lib';
import { FormDocument, FormField } from '../models/form-field.model';

@Injectable({ providedIn: 'root' })
export class PdfExportService {

  async exportToPdf(doc: FormDocument): Promise<void> {
    const pdfDoc = await PDFDocument.create();

    for (let pi = 0; pi < doc.pages.length; pi++) {
      const formPage = doc.pages[pi];
      const page = pdfDoc.addPage([formPage.width, formPage.height]);

      // Draw background PDF page if exists
      if (formPage.backgroundImage) {
        try {
          const b64 = formPage.backgroundImage.split(',')[1];
          const imgBytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
          const img = await pdfDoc.embedPng(imgBytes).catch(() => pdfDoc.embedJpg(imgBytes));
          page.drawImage(img, { x: 0, y: 0, width: formPage.width, height: formPage.height });
        } catch (e) {
          // white background
          page.drawRectangle({ x: 0, y: 0, width: formPage.width, height: formPage.height, color: rgb(1, 1, 1) });
        }
      } else {
        page.drawRectangle({ x: 0, y: 0, width: formPage.width, height: formPage.height, color: rgb(1, 1, 1) });
      }

      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const pageFields = doc.fields.filter(f => f.page === pi);

      for (const field of pageFields) {
        const pdfY = formPage.height - field.y - field.height;

        switch (field.type) {
          case 'text':
          case 'number':
          case 'date':
            this.drawTextField(page, field, pdfY, font, formPage.height);
            break;
          case 'textarea':
            this.drawTextArea(page, field, pdfY, font, formPage.height);
            break;
          case 'checkbox':
            this.drawCheckbox(page, field, pdfY);
            break;
          case 'radio':
            this.drawRadioGroup(page, field, pdfY, font, formPage.height);
            break;
          case 'signature':
            await this.drawSignature(page, field, pdfY, pdfDoc, formPage.height);
            break;
          case 'image':
            await this.drawImage(page, field, pdfY, pdfDoc, formPage.height);
            break;
        }
      }
    }

    const bytes = await pdfDoc.save();
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.name || 'form'}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  private hexToRgb(hex: string): { r: number; g: number; b: number } {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#000000');
    return result
      ? { r: parseInt(result[1], 16) / 255, g: parseInt(result[2], 16) / 255, b: parseInt(result[3], 16) / 255 }
      : { r: 0, g: 0, b: 0 };
  }

  private drawTextField(page: PDFPage, field: FormField, pdfY: number, font: any, pageHeight: number) {
    const c = this.hexToRgb(field.fontColor || '#000000');
    // Draw border
    page.drawRectangle({
      x: field.x, y: pdfY,
      width: field.width, height: field.height,
      borderColor: rgb(0.4, 0.4, 0.5),
      borderWidth: 1,
      color: rgb(0.97, 0.97, 1),
    });
    // Label above
    page.drawText(field.label, {
      x: field.x, y: pdfY + field.height + 4,
      size: 9, font,
      color: rgb(0.4, 0.4, 0.5),
    });
    // Value
    if (field.value) {
      page.drawText(String(field.value), {
        x: field.x + 6,
        y: pdfY + (field.height - (field.fontSize || 14)) / 2,
        size: field.fontSize || 14,
        font,
        color: rgb(c.r, c.g, c.b),
        maxWidth: field.width - 12,
      });
    }
  }

  private drawTextArea(page: PDFPage, field: FormField, pdfY: number, font: any, pageHeight: number) {
    page.drawRectangle({
      x: field.x, y: pdfY,
      width: field.width, height: field.height,
      borderColor: rgb(0.4, 0.4, 0.5),
      borderWidth: 1,
      color: rgb(0.97, 0.97, 1),
    });
    page.drawText(field.label, {
      x: field.x, y: pdfY + field.height + 4,
      size: 9, font, color: rgb(0.4, 0.4, 0.5),
    });
    if (field.value) {
      const lines = String(field.value).split('\n');
      const lineH = (field.fontSize || 13) * 1.4;
      lines.forEach((line, i) => {
        page.drawText(line, {
          x: field.x + 6,
          y: pdfY + field.height - 14 - i * lineH,
          size: field.fontSize || 13, font,
          color: rgb(0.1, 0.1, 0.1),
          maxWidth: field.width - 12,
        });
      });
    }
  }

  private drawCheckbox(page: PDFPage, field: FormField, pdfY: number) {
    page.drawRectangle({
      x: field.x, y: pdfY,
      width: field.width, height: field.height,
      borderColor: rgb(0.3, 0.3, 0.8),
      borderWidth: 2,
      color: field.checked ? rgb(0.2, 0.4, 1) : rgb(0.97, 0.97, 1),
    });
    if (field.checked) {
      page.drawText('✓', {
        x: field.x + 3, y: pdfY + 4,
        size: 16, color: rgb(1, 1, 1),
      });
    }
    page.drawText(field.label, {
      x: field.x + field.width + 8, y: pdfY + 6,
      size: 12, color: rgb(0.1, 0.1, 0.1),
    });
  }

  private drawRadioGroup(page: PDFPage, field: FormField, pdfY: number, font: any, pageHeight: number) {
    page.drawText(field.label, {
      x: field.x, y: pdfY + field.height + 4,
      size: 9, font, color: rgb(0.4, 0.4, 0.5),
    });
    const opts = field.options || [];
    opts.forEach((opt, i) => {
      const cy = pdfY + field.height - 14 - i * 22;
      page.drawCircle({ x: field.x + 8, y: cy, size: 7, borderColor: rgb(0.3, 0.3, 0.8), borderWidth: 1.5, color: rgb(1, 1, 1) });
      if (field.value === opt) {
        page.drawCircle({ x: field.x + 8, y: cy, size: 4, color: rgb(0.2, 0.4, 1) });
      }
      page.drawText(opt, { x: field.x + 20, y: cy - 5, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
    });
  }

  private async drawSignature(page: PDFPage, field: FormField, pdfY: number, pdfDoc: PDFDocument, pageHeight: number) {
    page.drawRectangle({
      x: field.x, y: pdfY,
      width: field.width, height: field.height,
      borderColor: rgb(0.3, 0.3, 0.8),
      borderWidth: 1.5,
      color: rgb(0.98, 0.98, 1),
    });
    if (field.signatureData) {
      try {
        const b64 = field.signatureData.split(',')[1];
        const imgBytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const img = await pdfDoc.embedPng(imgBytes);
        page.drawImage(img, { x: field.x + 4, y: pdfY + 4, width: field.width - 8, height: field.height - 8 });
      } catch (e) {}
    }
  }

  private async drawImage(page: PDFPage, field: FormField, pdfY: number, pdfDoc: PDFDocument, pageHeight: number) {
    if (field.imageData) {
      try {
        const b64 = field.imageData.split(',')[1];
        const imgBytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const img = field.imageData.startsWith('data:image/png')
          ? await pdfDoc.embedPng(imgBytes)
          : await pdfDoc.embedJpg(imgBytes);
        page.drawImage(img, { x: field.x, y: pdfY, width: field.width, height: field.height });
      } catch (e) {}
    } else {
      page.drawRectangle({ x: field.x, y: pdfY, width: field.width, height: field.height, borderColor: rgb(0.6, 0.6, 0.7), borderWidth: 1, color: rgb(0.93, 0.93, 0.95) });
    }
  }
}
