import { InvoiceService } from './invoices/invoice.service';
import { PaymentService } from './payments/payment.service';
import { ReceiptService } from './receipts/receipt.service';
import { InvoiceItem } from './shared/types';
import { InvoiceStatus, PaymentMethod, PaymentStatus } from './shared/enums';

const makeItem = (description: string, quantity: number, unitPrice: number): InvoiceItem => ({
  id: '',
  description,
  quantity,
  unitPrice,
  lineTotal: 0,
  // leave taxRate undefined to use the passed-in rate unless a line overrides it
  taxRate: undefined as unknown as number,
  taxAmount: 0,
});

describe('Billing system flows', () => {
  const invoiceService = new InvoiceService();
  const paymentService = new PaymentService();
  const receiptService = new ReceiptService();

  it('Scenario 1: calculates invoice totals with GST', () => {
    const items = [
      makeItem('Monthly Fee', 1, 500.0),
      makeItem('Activity Fee', 2, 25.5),
    ];

    const totals = invoiceService.calculateInvoiceTotal(items, 0.07);

    expect(totals.subtotal).toBeCloseTo(551.0, 2);
    expect(totals.totalTax).toBeCloseTo(38.57, 2);
    expect(totals.total).toBeCloseTo(589.57, 2);
  });

  it('Scenario 2: processes multiple payments including overpayment', () => {
    let invoice = invoiceService.createInvoice({
      invoiceNumber: 'INV-100',
      items: [makeItem('Service', 1, 1000)],
      taxRate: 0,
    });

    const first = paymentService.processPayment(invoice, 300, PaymentMethod.Cash);
    expect(first.remainingBalance).toBeCloseTo(700, 2);
    expect(first.updatedInvoice.outstandingAmount).toBeCloseTo(700, 2);
    expect(first.updatedInvoice.status).toBe(InvoiceStatus.Open);

    const second = paymentService.processPayment(
      first.updatedInvoice,
      750,
      PaymentMethod.BankTransfer,
    );

    expect(second.remainingBalance).toBeCloseTo(-50, 2);
    expect(second.overpaymentAmount).toBeCloseTo(50, 2);
    expect(second.updatedInvoice.status).toBe(InvoiceStatus.Overpaid);
  });

  it('Scenario 3: receipt allocation matches payment', () => {
    const invoice = invoiceService.createInvoice({
      invoiceNumber: 'INV-200',
      items: [makeItem('Monthly Fee', 1, 400), makeItem('Add-on', 2, 50)],
      taxRate: 0.07,
    });

    const payment = paymentService.processPayment(invoice, 200, PaymentMethod.Cash).payment;
    const receipt = receiptService.generateReceipt(payment, {
      ...invoice,
      outstandingAmount: invoice.outstandingAmount - payment.amount,
    });

    expect(receipt.totalPaid).toBeCloseTo(200, 2);
    const allocated = receipt.items.reduce((sum, item) => sum + item.paidAmount, 0);
    expect(allocated).toBeCloseTo(200, 2);
    expect(receipt.remainingBalance).toBeCloseTo(invoice.totalAmount - 200, 2);
  });

  it('Edge: zero-amount invoice is marked paid', () => {
    const invoice = invoiceService.createInvoice({
      invoiceNumber: 'INV-000',
      items: [makeItem('Free sample', 1, 0)],
      taxRate: 0.07,
    });

    expect(invoice.totalAmount).toBe(0);
    expect(invoice.status).toBe(InvoiceStatus.Paid);
  });

  it('Edge: negative amounts are rejected', () => {
    expect(() =>
      invoiceService.calculateInvoiceTotal([makeItem('Invalid', 1, -10)], 0.07),
    ).toThrow(/unitPrice/);
  });

  it('Edge: large amounts stay precise to cents', () => {
    const totals = invoiceService.calculateInvoiceTotal([makeItem('Enterprise', 1, 9999999.99)], 0);
    expect(totals.total).toBeCloseTo(9999999.99, 2);
  });

  it('Receipt generation fails for incomplete payment', () => {
    const invoice = invoiceService.createInvoice({
      invoiceNumber: 'INV-300',
      items: [makeItem('Service', 1, 100)],
      taxRate: 0.07,
    });
    const payment = {
      id: 'p1',
      invoiceId: invoice.id,
      amount: 100,
      paymentMethod: PaymentMethod.Cash,
      paymentDate: new Date(),
      referenceNumber: 'ref',
      status: PaymentStatus.Pending,
    };

    expect(() => receiptService.generateReceipt(payment, invoice)).toThrow(
      /incomplete payment/,
    );
  });
});

