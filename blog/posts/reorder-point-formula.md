---
title: Reorder Point Formula for Ecommerce (With a Copy-Paste Excel Version)
description: The reorder point and safety stock formulas, a worked example for a multichannel seller, and one Excel formula you can paste into your sheet today.
slug: reorder-point-formula
date: 2026-12-02
order: 7
type: Quick tip
topics: Inventory, Excel
keyword: reorder point formula
hero: /img/screens/forecast.jpg
hero_alt: FraterCorp reorder forecast with supplier lead time, order-enough-for days and suggested purchase
related: multichannel-inventory-management, ecommerce-sales-report-excel, amazon-seller-central-ai-tools
---

<div class="bl-key" markdown="1">
## The short version

- **Reorder point = (average daily sales × lead time in days) + safety stock**
- **Safety stock = (max daily sales × max lead time) − (average daily sales × average lead time)**
- Use sales from **every** channel that draws from the same stock.
</div>

A reorder point is the stock level at which you place your next purchase order, so new stock arrives before you run out. Shopify defines it as "the threshold at which new orders must be placed to prevent stockouts" ([Shopify](https://www.shopify.com/blog/safety-stock-vs-reorder-point)).

## The two formulas

Shopify writes them like this:

- Reorder point = (average sales rate × lead time) + safety stock
- Safety stock = (maximum daily sales × maximum lead time) − (average daily sales × average lead time)

The safety stock part covers the bad days: a sales spike, or a supplier who ships late.

## A worked example

A seller lists the same water bottle on Amazon, Shopify and Walmart.

| Input | Value |
|---|---|
| Average daily sales (all channels) | 12 units |
| Maximum daily sales (last 90 days) | 20 units |
| Average supplier lead time | 14 days |
| Maximum lead time | 21 days |

- Safety stock = (20 × 21) − (12 × 14) = 420 − 168 = **252 units**
- Reorder point = (12 × 14) + 252 = **420 units**

When stock on hand falls to 420, place the order.

<div class="bl-tip" markdown="1">
**The common mistake:** using one channel's sales. If Amazon sells 7 a day and Shopify 5, the shelf empties at 12 a day. Add the channels together.
</div>

## Paste this into Excel

Put average daily sales in B2, max daily sales in C2, average lead time in D2 and max lead time in E2. Then in F2:

```
=ROUNDUP(B2*D2 + (C2*E2 - B2*D2), 0)
```

That simplifies to `=ROUNDUP(C2*E2, 0)`, which is the worst-case demand over the worst-case lead time. Add a column G with stock on hand and flag rows to reorder:

```
=IF(G2<=F2, "Reorder", "")
```

## When the formula isn't enough

The basic formula assumes steady sales. Adjust when:

- **Seasonality hits.** Use the expected daily sales for the coming weeks, not the last 90 days. Holiday weeks can run far above average.
- **A product is new.** Use a similar product's history until you have your own.
- **You ship into FBA.** Add the inbound transfer time to the lead time.

For seasonal products, a forecast with weekly patterns beats a flat average. Read the full system in our [multichannel inventory guide](/blog/multichannel-inventory-management/).

## In FraterCorp

FraterCorp gives every SKU a forecast (Holt-Winters with weekly seasonality), days of cover, a stock-out date, safety stock and a reorder point, and turns it into a purchase order in one click.

<figure markdown="1">
![FraterCorp reorder forecast screen](/img/screens/forecast.jpg){ loading=lazy width=1440 height=900 }
<figcaption>Reorder forecast with supplier lead time. Demo workspace · sample data.</figcaption>
</figure>

<div class="bl-refs" markdown="1">
## References

1. Shopify, "Safety Stock vs. Reorder Point," Nov 23, 2023. <https://www.shopify.com/blog/safety-stock-vs-reorder-point>
2. Wikipedia, "Reorder point." <https://en.wikipedia.org/wiki/Reorder_point>
</div>
