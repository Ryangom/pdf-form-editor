import {
  Component, inject, Input, Output, EventEmitter,
  ViewChild, ElementRef, AfterViewInit, OnDestroy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormField } from '../../models/form-field.model';
import SignaturePad from 'signature_pad';

@Component({
  selector: 'app-signature-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './signature-modal.component.html',
  styleUrls: ['./signature-modal.component.scss']
})
export class SignatureModalComponent implements AfterViewInit, OnDestroy {
  @ViewChild('sigCanvas') sigCanvas!: ElementRef<HTMLCanvasElement>;
  @Input() field: FormField | null = null;
  @Output() saved = new EventEmitter<string>();
  @Output() cancelled = new EventEmitter<void>();

  signaturePad!: SignaturePad;
  isEmpty = true;
  penColor = '#1a1a2e';
  penSize = 2;

  ngAfterViewInit() {
    const canvas = this.sigCanvas.nativeElement;
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    this.signaturePad = new SignaturePad(canvas, {
      penColor: this.penColor,
      minWidth: this.penSize,
      maxWidth: this.penSize + 2,
    });

    this.signaturePad.addEventListener('endStroke', () => {
      this.isEmpty = this.signaturePad.isEmpty();
    });

    // Load existing signature
    if (this.field?.signatureData) {
      this.signaturePad.fromDataURL(this.field.signatureData);
      this.isEmpty = false;
    }
  }

  ngOnDestroy() {
    this.signaturePad?.off();
  }

  clear() {
    this.signaturePad.clear();
    this.isEmpty = true;
  }

  setPenColor(color: string) {
    this.penColor = color;
    this.signaturePad.penColor = color;
  }

  save() {
    if (this.isEmpty) return;
    const data = this.signaturePad.toDataURL('image/png');
    this.saved.emit(data);
  }

  cancel() {
    this.cancelled.emit();
  }

  onBackdropClick(e: MouseEvent) {
    if ((e.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.cancel();
    }
  }
}
