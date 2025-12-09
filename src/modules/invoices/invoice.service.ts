import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { InvoiceStatus } from '../shared/enums';
import { roundMoney, assertAmount, assertPositive, ensureId } from '../shared/utils';
import { Invoice, InvoiceItem, InvoiceTotals } from '../shared/types';

@Injectable()
export class InvoiceService {
  // Calculates line-level totals and aggregates subtotal/tax/total using provided tax rate or per-item overrides.
  calculateInvoiceTotal(items: InvoiceItem[], taxRate: number): InvoiceTotals {
    assertAmount(taxRate, 'taxRate');

    const normalizedItems = items.map((item) => {
      assertAmount(item.unitPrice, 'unitPrice');
      assertAmount(item.quantity, 'quantity');
      assertPositive(item.quantity, 'quantity');
      const effectiveTaxRate = item.taxRate ?? taxRate;
      assertAmount(effectiveTaxRate, 'taxRate');

      const lineTotal = roundMoney(item.quantity * item.unitPrice);
      const taxAmount = roundMoney(lineTotal * effectiveTaxRate);

      return {
        ...item,
        id: ensureId(item.id),
        taxRate: effectiveTaxRate,
        lineTotal,
        taxAmount,
      };
    });

    const subtotal = roundMoney(
      normalizedItems.reduce((sum, item) => sum + item.lineTotal, 0),
    );
    const totalTax = roundMoney(
      normalizedItems.reduce((sum, item) => sum + item.taxAmount, 0),
    );
    const total = roundMoney(subtotal + totalTax);

    return {
      items: normalizedItems,
      subtotal,
      totalTax,
      total,
    };
  }

  // Builds a full invoice with calculated totals, outstanding balance, and initial status.
  createInvoice(params: {
    invoiceNumber: string;
    invoiceDate?: Date;
    items: InvoiceItem[];
    taxRate: number;
  }): Invoice {
    const { invoiceNumber, invoiceDate = new Date(), items, taxRate } = params;
    if (!invoiceNumber?.trim()) {
      throw new Error('invoiceNumber is required');
    }

    const totals = this.calculateInvoiceTotal(items, taxRate);
    const outstandingAmount = roundMoney(totals.total);

    return {
      id: randomUUID(),
      invoiceNumber,
      invoiceDate,
      items: totals.items,
      totalAmount: totals.total,
      totalTax: totals.totalTax,
      outstandingAmount,
      status: outstandingAmount === 0 ? InvoiceStatus.Paid : InvoiceStatus.Open,
    };
  }
}

