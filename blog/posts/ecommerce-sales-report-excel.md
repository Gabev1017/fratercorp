---
title: How to Build an Ecommerce Sales Report in Excel That Refreshes Itself
description: Step-by-step guide to a daily multichannel sales report in Excel using Power Query. Combine Amazon, Shopify and Walmart exports, refresh on open, and add the five numbers that matter.
slug: ecommerce-sales-report-excel
date: 2026-12-02
order: 5
type: Guide
topics: Excel, Amazon, Shopify, Walmart
keyword: ecommerce sales report Excel
hero: /img/screens/excel.jpg
hero_alt: FraterCorp Excel and reports page with a daily order output workbook and charts
related: reorder-point-formula, multichannel-inventory-management, how-to-use-ai-in-ecommerce
---

<div class="bl-key" markdown="1">
## Key takeaways

- Use **Power Query** to combine order exports from every channel into one table, instead of copying and pasting.
- Drop each day's exports into one folder; the query picks up new files on refresh.
- Turn on **Refresh data when opening the file** and **Refresh every** in the query's properties.
- Track five numbers daily: orders, revenue, units, average order value and orders by channel.
</div>

Most sellers start with a spreadsheet, and many never leave. That's fine, as long as the spreadsheet updates itself. This guide builds a daily sales report that combines every channel and refreshes without manual copying.

## What you'll build

One workbook with:

1. A **Raw** sheet that Power Query fills from your channel exports
2. A **Daily** sheet with a PivotTable of orders and revenue by day and channel
3. A **Dashboard** with five headline numbers and one chart

## Step 1: Export orders from each channel

Download an order report from each marketplace in CSV format:

| Channel | Where to export |
|---|---|
| Amazon | An order report from the **Reports** menu in Seller Central |
| Shopify | **Orders → Export** in your admin ([Shopify Help Center](https://help.shopify.com/en/manual/orders/export-orders)) |
| Walmart | The order download on the **Orders** page in Seller Center |

Save every file into one folder, for example `Sales/Exports`. Name files with the channel and date, such as `amazon-2026-12-01.csv`.

<div class="bl-tip" markdown="1">
**Quick tip:** column names differ by channel. Amazon might say `purchase-date`; Shopify says `Created at`. You'll rename them to one set in Step 3.
</div>

## Step 2: Load the folder with Power Query

1. In Excel, go to **Data → Get Data → From File → From Folder**.
2. Pick your `Sales/Exports` folder.
3. Choose **Combine & Transform Data**. Power Query opens.

Power Query is Excel's built-in tool to import, refresh and shape data. In Excel for the web it can import from Excel workbooks, Text/CSV, XML, JSON, SQL Server, SharePoint lists and OData ([Microsoft Support](https://support.microsoft.com/en-us/excel/use-power-query-in-excel-for-the-web)). Use the Excel desktop app for the folder connector ([Microsoft Support](https://support.microsoft.com/en-us/excel/import-data-from-a-folder-with-multiple-files-power-query)).

## Step 3: Make every channel look the same

Because each channel has different columns, the cleanest approach is one query per channel, then an append:

1. Create a query per channel that filters the folder to that channel's files (for example, file name starts with `amazon-`).
2. In each, keep only the columns you need and rename them to a shared set: `Date`, `Order ID`, `SKU`, `Units`, `Revenue`, `Channel`.
3. Add a custom column `Channel` with the channel name.
4. Use **Home → Append Queries as New** to stack them into one `AllOrders` table.
5. **Close & Load** to the Raw sheet.

## Step 4: Set it to refresh itself

Microsoft documents two refresh options on the query's properties ([Microsoft Support](https://support.microsoft.com/en-us/excel/refresh-an-external-data-connection-in-excel)):

1. Go to **Data → Queries & Connections**, open the **Connections** tab, right-click your query and choose **Properties**.
2. On the **Usage** tab, tick **Refresh data when opening the file**.
3. Tick **Refresh every** and enter a number of minutes.

Microsoft notes that refresh on open needs data connections enabled (via the Trust Center prompt or a trusted location).

## Step 5: Add the five numbers that matter

Insert a PivotTable from `AllOrders` with Date in rows and Channel in columns. Then add these to the Dashboard sheet:

| Metric | Formula idea |
|---|---|
| Orders today | `=COUNTIFS(AllOrders[Date],TODAY())` |
| Revenue today | `=SUMIFS(AllOrders[Revenue],AllOrders[Date],TODAY())` |
| Units today | `=SUMIFS(AllOrders[Units],AllOrders[Date],TODAY())` |
| Average order value | Revenue ÷ Orders |
| Share by channel | Channel revenue ÷ total revenue |

Add one line chart of revenue by day for the last 30 days. That's the report.

## Where this setup breaks

The spreadsheet approach works, but it has limits:

- **Someone still downloads the exports.** Power Query refreshes the folder; it doesn't fetch new files from Amazon.
- **It's a day behind.** You see yesterday's orders, not this morning's.
- **Stock isn't in it.** Sales reports don't tell you what's left on the shelf.

When those limits start to cost you, move the data collection upstream so the workbook is fed automatically. You can keep Excel as the front end.

## Frequently asked questions

### Can Excel pull Amazon orders automatically?

Not by itself. Excel can refresh files and databases it can reach, but it doesn't log in to Seller Central. You need either a manual export or a tool that writes the orders somewhere Excel can read.

### Does Power Query refresh in Excel for the web?

Microsoft says viewing and refreshing queries in Excel for the web is available to Microsoft 365 subscribers. Timed refresh settings are set in the desktop app.

### What's the best way to compare marketplaces in Excel?

Use one combined table with a Channel column and a PivotTable with Channel in the columns. For profit, add fees per channel; our [free profit calculator](/profit-calculator.html) shows typical fees.

## See it in FraterCorp

FraterCorp keeps a live Excel workbook of daily orders per platform that Excel, Google Sheets or Power BI can refresh, plus a dated copy each day kept for 120 days and 8 report presets with charts.

<div class="bl-shots" markdown="1">
<figure markdown="1">
![FraterCorp Excel and reports page with daily order output and charts](/img/screens/excel.jpg){ loading=lazy width=1440 height=900 }
<figcaption>A workbook that fills itself, with report presets. Demo workspace · sample data.</figcaption>
</figure>
<figure markdown="1">
![FraterCorp dashboard with revenue and order tiles](/img/screens/dashboard.jpg){ loading=lazy width=1440 height=900 }
<figcaption>The same numbers on the dashboard. Demo workspace · sample data.</figcaption>
</figure>
</div>

<div class="bl-refs" markdown="1">
## References

1. Microsoft Support, "Refresh an external data connection in Excel." <https://support.microsoft.com/en-us/excel/refresh-an-external-data-connection-in-excel>
2. Microsoft Support, "Use Power Query in Excel for the web." <https://support.microsoft.com/en-us/excel/use-power-query-in-excel-for-the-web>
3. Microsoft Support, "Import data from a folder with multiple files (Power Query)." <https://support.microsoft.com/en-us/excel/import-data-from-a-folder-with-multiple-files-power-query>
4. Shopify Help Center, "Exporting orders." <https://help.shopify.com/en/manual/orders/export-orders>
</div>
