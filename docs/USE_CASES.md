# MarketSphere Use Cases

## UC-01: Discover a product

**Actor:** Visitor or buyer  
**Flow:** Open the catalog; search or choose filters and sort order; browse paginated results; open a product; inspect variants, availability, reviews, and recommendations.  
**Related endpoints:** GET products, taxonomies, product detail, reviews, recommendations.

## UC-02: Register and approve a vendor

**Actors:** Vendor applicant, operations, admin  
**Flow:** Applicant registers as vendor and submits store details and verification document. The vendor remains pending. Staff review the application, record a decision and note, and approve/reject/suspend it. Status history and audit entries are recorded.

## UC-03: Publish a catalog item

**Actors:** Approved vendor, operations/admin  
**Flow:** Vendor creates a product with category, images, tags, attributes, and one or more SKU variants. Staff moderate the listing. Vendor updates prices and inventory; buyers see active approved products.

## UC-04: Place a multi-vendor order

**Actor:** Buyer  
**Flow:** Buyer adds variant quantities to cart, saves/selects a delivery address, optionally validates a coupon, reserves stock, selects delivery and simulated payment method, then places the order. The backend splits the parent order by vendor and records order items and payment state in a transaction.

## UC-05: Fulfil an order

**Actors:** Vendor, operations  
**Flow:** Authorized staff advance an allowed order stage, add carrier/tracking details, and create status history. Delivery creates vendor earnings/commission ledger entries and low-stock notifications where appropriate.

## UC-06: Cancel, return, or dispute

**Actors:** Buyer, vendor, operations/admin  
**Flow:** Buyer cancellation is allowed only at eligible early stages. For delivered orders, buyer can request refund/replacement with evidence. Vendor/operations record decisions and status history. A buyer/vendor may raise a dispute; operations/admin record its resolution.

## UC-07: Review a purchase

**Actor:** Buyer  
**Flow:** Buyer submits a rating and comment for a product purchased in a delivered order. The backend verifies the purchase and prevents duplicate reviews for the same order. Staff can moderate reviews.

## UC-08: Review business performance

**Actors:** Vendor, operations, admin  
**Flow:** Each role opens its dashboard for KPIs, orders, sales, stock, and operational queues. Authorized users export sales/commission or fulfilment/returns CSV reports. Buyer or authorized staff prints an invoice as PDF.
