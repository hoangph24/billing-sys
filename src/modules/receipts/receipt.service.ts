import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PaymentStatus } from '../shared/enums';
import { roundMoney } from '../shared/utils';
import { Invoice, Receipt, ReceiptItem, Payment } from '../shared/types';

@Injectable()
export class ReceiptService {
  // Generates a receipt for a completed payment and allocates the paid amount across invoice items.
  generateReceipt(payment: Payment, invoice: Invoice): Receipt {
    if (!payment || !invoice) {
      throw new Error('payment and invoice are required');
    }
    if (payment.invoiceId !== invoice.id) {
      throw new Error('payment does not belong to invoice');
    }
    if (payment.status !== PaymentStatus.Completed) {
      throw new Error('cannot generate receipt for incomplete payment');
    }

    const items = this.allocatePayment(payment.amount, invoice);

    return {
      id: randomUUID(),
      paymentId: payment.id,
      receiptNumber: `RCPT-${Date.now()}`,
      receiptDate: new Date(),
      totalPaid: payment.amount,
      remainingBalance: invoice.outstandingAmount,
      items,
    };
  }

  // Allocates a payment proportionally to line totals (ignoring tax) and derives tax portion per line.
  private allocatePayment(amount: number, invoice: Invoice): ReceiptItem[] {
    const baseTotal = invoice.items.reduce((sum, item) => sum + item.lineTotal, 0);
    if (baseTotal <= 0) {
      return invoice.items.map((item) => ({
        invoiceItemId: item.id,
        description: item.description,
        paidAmount: 0,
        taxPortion: 0,
      }));
    }

    return invoice.items.map((item) => {
      const weight = item.lineTotal / baseTotal;
      const paidAmount = roundMoney(amount * weight);
      const taxPortion = roundMoney(item.taxAmount * (paidAmount / item.lineTotal || 0));
      return {
        invoiceItemId: item.id,
        description: item.description,
        paidAmount,
        taxPortion,
      };
    });
  }
}

