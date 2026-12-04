---
title: How to Connect Amazon and Shopify to QuickBooks Online (2026 Guide)
description: How the new QuickBooks Online e-commerce connectors work for Amazon Seller Central and Shopify, summary vs individual sales, payout reconciliation, fees, sales tax, and the mistakes that double-count revenue.
slug: quickbooks-online-amazon-shopify
date: 2026-12-04
order: 12
type: Guide
topics: Amazon, Shopify, Excel
keyword: quickbooks online amazon integration
hero: /img/screens/connections.jpg
hero_alt: FraterCorp Connections screen with marketplaces, QuickBooks and Excel
related: ecommerce-sales-report-excel, shopify-ai-tools-sidekick, amazon-seller-central-ai-tools
---

<div class="bl-key" markdown="1">
## Key takeaways

- Intuit's new e-commerce connectors in QuickBooks Online replace the older OneSaas-based connectors for Shopify, Amazon Seller Central, eBay, Etsy, Wix, WooCommerce, BigCommerce and Squarespace.
- **Payout reconciliation** is available for Amazon and Shopify; other channels import orders, with payouts planned.
- The connectors sync **every few hours** and **don't sync inventory both ways**.
- The #1 mistake: picking a start date that overlaps sales you already recorded, which double-counts revenue.
</div>

Marketplace accounting is hard for one reason: the money that lands in your bank is not your sales. A payout is sales minus referral fees, fulfillment fees, refunds, ad charges and reserves, plus taxes the marketplace collected for the state. Your books need each piece in the right account.

## What changed in QuickBooks Online in 2026

Intuit moved QuickBooks Online users to new e-commerce connectors. According to Intuit's help article (updated October 28, 2026), they replace the older connectors for Shopify, Amazon Seller Central, eBay, Etsy, Wix, WooCommerce, BigCommerce and Squarespace ([Intuit](https://quickbooks.intuit.com/learn-support/en-us/help-article/sales-channels/migrate-new-quickbooks-online-e-commerce/L1yLsHvLk_US_en_US)). Points to know:

| Topic | What Intuit says |
|---|---|
| Payout reconciliation | Available for Amazon Seller and Shopify; other channels get order import, payouts planned |
| Sync frequency | Every few hours |
| Inventory | No two-way inventory sync |
| Transaction detail | Imports individual transactions rather than one summary per payout |
| Start date | Choose one that doesn't overlap transactions already in your books |

## Connecting Shopify to QuickBooks Online

Intuit's Shopify connector guide walks through the setup ([Intuit](https://quickbooks.intuit.com/learn-support/en-us/help-article/manage-integrations/shopify-quickbooks-online-integration-guide/L8bw6PiWJ_US_en_US)). The decisions that matter:

1. **Record sales individually or as a summary.** Individual keeps customer-level detail. Summary keeps your books lighter if you have hundreds of orders a day.
2. **Payouts: "Review and add" or "Add automatically."** Start with review until you trust the mapping.
3. **Fees.** Shopify fees go to a dedicated expense account, so your gross sales stay gross.
4. **Timing.** Transactions usually appear in "For review" within about 2 hours.

## Connecting Amazon Seller Central

The Amazon connector follows the same model: connect the seller account, choose a start date, map accounts, then review payouts. Set up these accounts first so every line has a home:

- **Sales income** (gross product sales)
- **Shipping income** (if you charge it)
- **Marketplace fees** (referral, closing fees)
- **Fulfillment fees** (FBA)
- **Advertising** (sponsored ads charged against the payout)
- **Refunds and returns** (contra-revenue)
- **Sales tax payable** for marketplace-facilitator tax

<div class="bl-tip" markdown="1">
**Marketplace-facilitator sales tax.** In most U.S. states, Amazon, Walmart and other marketplaces collect and remit sales tax for you. Intuit's guidance routes those amounts through Sales Tax Payable so they don't inflate your revenue. Ask your accountant how to record them for your states.
</div>

## Reconcile a payout in 5 steps

1. Download the payout or settlement report from Seller Central or Shopify.
2. Match the net deposit in your bank feed to the payout in QuickBooks.
3. Check that gross sales, fees, refunds and taxes add up to the net deposit.
4. Investigate any gap (a reserve, an adjustment, a reimbursement) before you accept it.
5. Lock the period once the month's payouts all match.

## Common mistakes

- **Overlapping start dates.** If you already entered October by hand, start the connector on November 1.
- **Recording deposits as sales.** Net deposits understate revenue and hide fees.
- **Two tools posting the same sales.** Turn off an old connector or app before you turn on a new one.
- **Ignoring inventory.** The connectors don't sync stock both ways, so keep inventory in the system that runs your channels. See our [multichannel inventory guide](/blog/multichannel-inventory-management/).

## FAQ

**Does QuickBooks Online sync Amazon inventory?**
Not both ways, according to Intuit. Manage stock in your channel or operations tool.

**How often do the QuickBooks e-commerce connectors sync?**
Every few hours, per Intuit's help article.

**Should I record sales individually or as a summary?**
Individual gives detail per order; summary keeps books small for high order volume. Ask your accountant which fits your reporting.

This guide is general information, not accounting or tax advice.

## See it in FraterCorp

FraterCorp connects to QuickBooks Online and posts daily sales as sales receipts. It also has its own books (ledger, bank reconciliation, sales tax) and a live Excel workbook if you prefer to [build reports in Excel](/blog/ecommerce-sales-report-excel/).

<div class="bl-shots" markdown="1">
<figure markdown="1">
![FraterCorp connections screen with QuickBooks](/img/screens/connections.jpg){ loading=lazy width=1440 height=900 }
<figcaption>Connections: marketplaces, QuickBooks and Excel on one screen. Demo workspace · sample data.</figcaption>
</figure>
<figure markdown="1">
![FraterCorp live Excel workbook](/img/screens/excel.jpg){ loading=lazy width=1440 height=900 }
<figcaption>Live Excel workbook per marketplace. Demo workspace · sample data.</figcaption>
</figure>
</div>

<div class="bl-refs" markdown="1">
## References

1. Intuit, QuickBooks Online e-commerce connectors help article, updated Oct 28, 2026. <https://quickbooks.intuit.com/learn-support/en-us/help-article/sales-channels/migrate-new-quickbooks-online-e-commerce/L1yLsHvLk_US_en_US>
2. Intuit, Shopify Connector by QuickBooks integration guide. <https://quickbooks.intuit.com/learn-support/en-us/help-article/manage-integrations/shopify-quickbooks-online-integration-guide/L8bw6PiWJ_US_en_US>
</div>
