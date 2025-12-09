import { InvoiceStatus, PaymentMethod, PaymentStatus } from './enums';

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  taxRate: number;
  taxAmount: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: Date;
  items: InvoiceItem[];
  totalAmount: number;
  totalTax: number;
  outstandingAmount: number;
  status: InvoiceStatus;
}

export interface InvoiceTotals {
  items: InvoiceItem[];
  subtotal: number;
  totalTax: number;
  total: number;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate: Date;
  referenceNumber: string;
  status: PaymentStatus;
}

export interface PaymentResult {
  payment: Payment;
  updatedInvoice: Invoice;
  remainingBalance: number;
  overpaymentAmount?: number;
}

export interface ReceiptItem {
  invoiceItemId: string;
  description: string;
  paidAmount: number;
  taxPortion: number;
}

export interface Receipt {
  id: string;
  paymentId: string;
  receiptNumber: string;
  receiptDate: Date;
  totalPaid: number;
  remainingBalance: number;
  items: ReceiptItem[];
}

export interface PaymentAllocation {
  invoiceItemId: string;
  allocatedAmount: number;
}

