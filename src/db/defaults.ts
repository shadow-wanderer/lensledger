import type { ContractTemplate } from '../types'

export const DEFAULT_TERMS =
  'A non-refundable retainer is required to reserve the date. The balance is due by the due date shown. ' +
  'Late balances may delay delivery of final images.'

export const WEDDING_CONTRACT = `PHOTOGRAPHY SERVICES AGREEMENT

This agreement is made on {{today}} between {{company.name}} ("Photographer"), {{company.address}}, and {{client.name}} ("Client"), {{client.address}}.

1. EVENT AND SERVICES
Photographer will provide photography services for "{{job.title}}" ({{job.type}}) on {{job.date}} ({{job.time}}) at {{job.location}}, as itemized in the attached quote or invoice.

2. FEES AND PAYMENT
The total fee is {{total}}. A retainer of {{deposit}} is due upon signing to reserve the date and is non-refundable. The remaining balance of {{balance}} is due by the invoice due date.

3. COPYRIGHT AND USAGE
Photographer retains copyright to all images. Client receives a personal-use license to print and share the delivered images. Commercial use requires a separate written license.

4. DELIVERY
Edited images are delivered through an online gallery. Delivery time is an estimate and begins after the balance is paid in full.

5. CANCELLATION AND RESCHEDULING
If Client cancels, the retainer is forfeited. Rescheduling is subject to Photographer's availability and may require a new retainer.

6. LIABILITY
If Photographer cannot perform because of illness, emergency, or equipment failure, Photographer will make reasonable efforts to arrange a replacement. Liability is limited to the fees paid. Photographer is not responsible for events outside its control.

7. MODEL RELEASE
Client grants Photographer permission to use selected images for portfolio and promotion unless Client opts out in writing.

Contact: {{company.email}} / {{company.phone}}`

export const SIMPLE_CONTRACT = `SHORT-FORM PHOTOGRAPHY AGREEMENT

{{company.name}} will photograph "{{job.title}}" for {{client.name}} on {{job.date}} at {{job.location}}.

Total fee: {{total}}. Retainer due on signing: {{deposit}}. Balance: {{balance}}.

Photographer retains copyright; Client receives a personal-use license for the delivered images. Commercial use requires a separate license. The retainer is non-refundable.

Agreed on {{today}}.`

export const COMMERCIAL_CONTRACT = `COMMERCIAL PHOTOGRAPHY AND LICENSE AGREEMENT

{{company.name}} ("Photographer") will create images for {{client.name}} ("Client") for the project "{{job.title}}" on {{job.date}} at {{job.location}}.

1. FEES: Total {{total}}; retainer {{deposit}} due on signing; balance {{balance}} due per the invoice.

2. LICENSE: Upon full payment, Client receives a non-exclusive license to use the final images for its own business marketing (web, social, print) for the term and media listed on the quote. Resale, sublicensing, or use outside that scope requires written permission and additional fees.

3. OWNERSHIP: Photographer owns the copyright and all unedited and unselected images.

4. CREDIT: Client will credit Photographer where practical for web and editorial use.

5. RELEASES: Client is responsible for obtaining property and trademark releases for locations and products it supplies.

6. CANCELLATION: Cancellation within 7 days of the shoot is billed at 50% of the total fee.`

export function defaultTemplates(companyId: string, newId: () => string): ContractTemplate[] {
  return [
    { id: newId(), companyId, name: 'Wedding / event agreement', body: WEDDING_CONTRACT },
    { id: newId(), companyId, name: 'Short-form session agreement', body: SIMPLE_CONTRACT },
    { id: newId(), companyId, name: 'Commercial license agreement', body: COMMERCIAL_CONTRACT },
  ]
}
