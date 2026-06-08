export type FieldType = 'text' | 'textarea' | 'checkbox' | 'radio' | 'signature' | 'image' | 'date' | 'number';

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  value?: any;
  x: number;
  y: number;
  width: number;
  height: number;
  page: number;
  required?: boolean;
  fontSize?: number;
  fontColor?: string;
  bgColor?: string;
  borderColor?: string;
  options?: string[]; // for radio
  checked?: boolean;  // for checkbox
  signatureData?: string; // base64 for signature
  imageData?: string; // base64 for image
}

export interface FormPage {
  id: string;
  width: number;
  height: number;
  backgroundImage?: string; // base64 of PDF page render
}

export interface FormDocument {
  id: string;
  name: string;
  pages: FormPage[];
  fields: FormField[];
  createdAt: Date;
}
