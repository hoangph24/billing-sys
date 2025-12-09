export enum InvoiceStatus {
  Draft = 'draft',
  Open = 'open',
  Paid = 'paid',
  Overpaid = 'overpaid',
  Cancelled = 'cancelled',
}

export enum PaymentMethod {
  Cash = 'cash',
  BankTransfer = 'bank_transfer',
}

export enum PaymentStatus {
  Pending = 'pending',
  Completed = 'completed',
  Failed = 'failed',
}

