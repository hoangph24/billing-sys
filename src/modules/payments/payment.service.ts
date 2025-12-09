import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { InvoiceStatus, PaymentMethod, PaymentStatus } from '../shared/enums';
import { assertPositive, roundMoney } from '../shared/utils';
import { Invoice, Payment, PaymentResult } from '../shared/types';

@Injectable()
export class PaymentService {
  // Processes a payment against an invoice, updates outstanding balance, and flags overpayments.
  processPayment(
    invoice: Invoice,
    paymentAmount: number,
    paymentMethod: PaymentMethod,
  ): PaymentResult {
    if (!invoice) {
      throw new Error('invoice is required');
    }
    assertPositive(paymentAmount, 'paymentAmount');

    const payment: Payment = {
      id: randomUUID(),
      invoiceId: invoice.id,
      amount: roundMoney(paymentAmount),
      paymentMethod,
      paymentDate: new Date(),
      referenceNumber: this.buildReference(paymentMethod),
      status: PaymentStatus.Completed,
    };

    const remainingBalance = roundMoney(invoice.outstandingAmount - payment.amount);
    const overpaymentAmount = remainingBalance < 0 ? Math.abs(remainingBalance) : undefined;

    const updatedInvoice: Invoice = {
      ...invoice,
      outstandingAmount: remainingBalance,
      status: this.resolveInvoiceStatus(remainingBalance, invoice.status),
    };

    return {
      payment,
      updatedInvoice,
      remainingBalance,
      overpaymentAmount,
    };
  }

  // Resolves the invoice status based on remaining balance while preserving cancelled state.
  private resolveInvoiceStatus(remainingBalance: number, current: InvoiceStatus): InvoiceStatus {
    if (remainingBalance < 0) return InvoiceStatus.Overpaid;
    if (remainingBalance === 0) return InvoiceStatus.Paid;
    if (current === InvoiceStatus.Cancelled) return InvoiceStatus.Cancelled;
    return InvoiceStatus.Open;
  }

  // Generates a lightweight payment reference per method.
  private buildReference(method: PaymentMethod): string {
    const prefix = method === PaymentMethod.Cash ? 'CASH' : 'BANK';
    return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  }
}

