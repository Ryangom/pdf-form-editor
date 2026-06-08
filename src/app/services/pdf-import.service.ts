import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class PdfImportService {

  async loadPdfAsImages(file: File): Promise<{ width: number; height: number; backgroundImage: string }[]> {
    const pdfjsLib = (window as any)['pdfjs-dist/build/pdf'] || await this.loadPdfjs();
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pages: { width: number; height: number; backgroundImage: string }[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1.5 });

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d')!;

      await page.render({ canvasContext: ctx, viewport }).promise;

      // Scale dimensions to ~794px wide (A4)
      const scale = 794 / viewport.width;

      pages.push({
        width: 794,
        height: Math.round(viewport.height * scale),
        backgroundImage: canvas.toDataURL('image/png')
      });
    }

    return pages;
  }

  private async loadPdfjs(): Promise<any> {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.onload = () => resolve((window as any)['pdfjs-dist/build/pdf']);
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
}
