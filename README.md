# Billing System (Invoices, Payments, Receipts)

## 📐 Architecture & Design Pattern

### Decoupling Business Logic from Infrastructure
This project follows the principles of **Clean Architecture**. I intentionally treated the Payment System as a **Domain Service** rather than a Web Server.

**Why no Controllers?**
The requirement asks for a payment processing function, which belongs to the *Domain Layer*. Implementing a REST API (Controller Layer) would couple the business logic with a specific transport mechanism (HTTP).

By isolating the logic in Services (`InvoiceService`, `PaymentService`), the system achieves:
* **Testability:** Logic can be tested in isolation without mocking HTTP requests.
* **Portability:** The same logic can be reused for a REST API, a GraphQL resolver, or a background worker without modification.
* **Clarity:** The code explicitly reflects the financial domain models, not the framework boilerplate.

## Module Overview
- `invoices`: Calculates line totals, GST (7%), and builds invoices.
- `payments`: Processes payments (cash, bank transfer), supports partial/over-payment, updates invoice state.
- `receipts`: Generates payment confirmations with per-line allocations.
- `shared`: Financial enums, interfaces, and helpers to avoid circular deps.

## Key Interfaces
- `Invoice`, `InvoiceItem`, `Payment`, `Receipt` plus helper types (`InvoiceTotals`, `PaymentResult`, `ReceiptItem`).
- Enums: `InvoiceStatus`, `PaymentMethod`, `PaymentStatus`.

## Core Functions
- `calculateInvoiceTotal(items, taxRate)` → normalized items, subtotal, tax, total.
- `processPayment(invoice, paymentAmount, paymentMethod)` → `PaymentResult` with outstanding/overpayment handling.
- `generateReceipt(payment, invoice)` → receipt with allocations and remaining balance.

## Design Decisions & Validations
- Amount math rounded to cents via `roundMoney` to avoid floating drift.
- Rejects negative quantities/prices; zero-amount invoices are marked `paid`.
- Payment methods restricted to cash and bank transfer; receipt only for completed payments.
- Overpayments flagged and invoice status becomes `overpaid`.

## Example Usage
```ts
const invoice = invoiceService.createInvoice({
  invoiceNumber: 'INV-001',
  items: [
    { description: 'Monthly Fee', quantity: 1, unitPrice: 500, lineTotal: 0, taxRate: 0, taxAmount: 0, id: '' },
    { description: 'Activity Fee', quantity: 2, unitPrice: 25.5, lineTotal: 0, taxRate: 0, taxAmount: 0, id: '' },
  ],
  taxRate: 0.07,
});

const paymentResult = paymentService.processPayment(invoice, 300, PaymentMethod.Cash);
const receipt = receiptService.generateReceipt(paymentResult.payment, paymentResult.updatedInvoice);
```

## Tests
- Run `npm test`.
- Coverage includes:
  - Scenario 1: GST invoice calculation (expected 589.57 total).
  - Scenario 2: Multiple payments with overpayment detection.
  - Scenario 3: Receipt allocation and validation checks.
  - Edge cases: zero-amount invoices, negative amounts rejection, large values precision, incomplete payment receipt rejection.

## Assumptions / Limits
- In-memory logic only (no DB); IDs generated via `crypto.randomUUID` where missing.
- Tax rate validated per call; defaults per line fall back to provided rate.
- Receipt allocations are proportional to line totals.
