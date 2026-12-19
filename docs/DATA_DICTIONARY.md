# MarketSphere Data Dictionary

Generated from backend/src/db/schema.sql. Database constraints and indexes in that schema are authoritative. TypeORM EntitySchemas map the same 32 tables and their foreign-key relations.

## users

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| full_name | VARCHAR(120) | NOT NULL |
| email | VARCHAR(180) | NOT NULL |
| password_hash | TEXT | NOT NULL |
| phone | VARCHAR(30) | nullable |
| role | VARCHAR(20) | NOT NULL; default 'buyer' |
| avatar_url | TEXT | nullable |
| is_active | BOOLEAN | NOT NULL; default TRUE |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |
| updated_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CHECK (role IN ('buyer', 'vendor', 'operations', 'admin'))

## user_addresses

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| user_id | INTEGER | NOT NULL; FK to users.id |
| label | VARCHAR(50) | NOT NULL; default 'Home' |
| recipient_name | VARCHAR(120) | NOT NULL |
| phone | VARCHAR(30) | NOT NULL |
| street_line1 | VARCHAR(200) | NOT NULL |
| street_line2 | VARCHAR(200) | nullable |
| city | VARCHAR(100) | NOT NULL |
| state | VARCHAR(100) | NOT NULL |
| postal_code | VARCHAR(30) | NOT NULL |
| country | VARCHAR(80) | NOT NULL; default 'Pakistan' |
| is_default | BOOLEAN | NOT NULL; default FALSE |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## vendors

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| user_id | INTEGER | NOT NULL; FK to users.id |
| store_name | VARCHAR(150) | NOT NULL |
| slug | VARCHAR(160) | NOT NULL |
| description | TEXT | nullable |
| logo_url | TEXT | nullable |
| banner_url | TEXT | nullable |
| business_reg_no | VARCHAR(100) | nullable |
| tax_id | VARCHAR(100) | nullable |
| bank_account_title | VARCHAR(150) | nullable |
| bank_iban | VARCHAR(60) | nullable |
| verification_doc_url | TEXT | nullable |
| status | VARCHAR(20) | NOT NULL; default 'pending' |
| commission_rate | NUMERIC(5,2) | NOT NULL; default 10.00 |
| rejection_reason | TEXT | nullable |
| verified_at | TIMESTAMPTZ | nullable |
| approved_by | INTEGER | nullable; FK to users.id |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |
| updated_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'suspended'))
- CHECK (commission_rate >= 0 AND commission_rate <= 50)

## vendor_approval_history

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| vendor_id | INTEGER | NOT NULL; FK to vendors.id |
| previous_status | VARCHAR(20) | nullable |
| new_status | VARCHAR(20) | NOT NULL |
| changed_by | INTEGER | nullable; FK to users.id |
| note | TEXT | nullable |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## categories

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| name | VARCHAR(100) | NOT NULL |
| slug | VARCHAR(120) | NOT NULL |
| parent_id | INTEGER | nullable; FK to categories.id |
| description | TEXT | nullable |
| image_url | TEXT | nullable |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## brands

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| name | VARCHAR(100) | NOT NULL |
| slug | VARCHAR(120) | NOT NULL |
| logo_url | TEXT | nullable |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## tags

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| name | VARCHAR(60) | NOT NULL |
| slug | VARCHAR(80) | NOT NULL |

## products

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| vendor_id | INTEGER | NOT NULL; FK to vendors.id |
| category_id | INTEGER | NOT NULL; FK to categories.id |
| brand_id | INTEGER | nullable; FK to brands.id |
| title | VARCHAR(200) | NOT NULL |
| slug | VARCHAR(220) | NOT NULL |
| description | TEXT | NOT NULL |
| attributes_summary | JSONB | NOT NULL; default '{}'::jsonb |
| moderation_status | VARCHAR(20) | NOT NULL; default 'approved' |
| moderation_note | TEXT | nullable |
| is_active | BOOLEAN | NOT NULL; default TRUE |
| avg_rating | NUMERIC(3,2) | NOT NULL; default 0.00 |
| review_count | INTEGER | NOT NULL; default 0 |
| total_sold | INTEGER | NOT NULL; default 0 |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |
| updated_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'flagged'))

## product_tags

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| product_id | INTEGER | NOT NULL; FK to products.id |
| tag_id | INTEGER | NOT NULL; FK to tags.id |

Table constraints:

- PRIMARY KEY (product_id, tag_id)

## product_images

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| product_id | INTEGER | NOT NULL; FK to products.id |
| image_url | TEXT | NOT NULL |
| alt_text | VARCHAR(200) | nullable |
| is_primary | BOOLEAN | NOT NULL; default FALSE |
| sort_order | INTEGER | NOT NULL; default 0 |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## product_variants

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| product_id | INTEGER | NOT NULL; FK to products.id |
| sku | VARCHAR(80) | NOT NULL |
| variant_name | VARCHAR(120) | NOT NULL |
| attributes | JSONB | NOT NULL; default '{}'::jsonb |
| price | NUMERIC(12,2) | NOT NULL |
| compare_at_price | NUMERIC(12,2) | nullable |
| stock_quantity | INTEGER | NOT NULL; default 0 |
| reserved_quantity | INTEGER | NOT NULL; default 0 |
| low_stock_threshold | INTEGER | NOT NULL; default 5 |
| is_active | BOOLEAN | NOT NULL; default TRUE |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |
| updated_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CONSTRAINT chk_reserved_lte_stock CHECK (reserved_quantity <= stock_quantity)

## flash_sales

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| title | VARCHAR(150) | NOT NULL |
| description | TEXT | nullable |
| starts_at | TIMESTAMPTZ | NOT NULL |
| ends_at | TIMESTAMPTZ | NOT NULL |
| is_active | BOOLEAN | NOT NULL; default TRUE |
| created_by | INTEGER | nullable; FK to users.id |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CONSTRAINT chk_flash_sale_dates CHECK (ends_at > starts_at)

## flash_sale_items

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| flash_sale_id | INTEGER | NOT NULL; FK to flash_sales.id |
| variant_id | INTEGER | NOT NULL; FK to product_variants.id |
| flash_price | NUMERIC(12,2) | NOT NULL |
| allocated_stock | INTEGER | NOT NULL |
| sold_count | INTEGER | NOT NULL; default 0 |

Table constraints:

- UNIQUE (flash_sale_id, variant_id)
- CONSTRAINT chk_flash_sold_lte_alloc CHECK (sold_count <= allocated_stock)

## coupons

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| code | VARCHAR(40) | NOT NULL |
| vendor_id | INTEGER | nullable; FK to vendors.id |
| discount_type | VARCHAR(20) | NOT NULL |
| discount_value | NUMERIC(12,2) | NOT NULL |
| min_order_amount | NUMERIC(12,2) | NOT NULL; default 0 |
| max_discount_amount | NUMERIC(12,2) | nullable |
| usage_limit | INTEGER | nullable |
| used_count | INTEGER | NOT NULL; default 0 |
| starts_at | TIMESTAMPTZ | NOT NULL; default NOW() |
| expires_at | TIMESTAMPTZ | NOT NULL |
| is_active | BOOLEAN | NOT NULL; default TRUE |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## carts

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| user_id | INTEGER | NOT NULL; FK to users.id |
| updated_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## cart_items

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| cart_id | INTEGER | NOT NULL; FK to carts.id |
| variant_id | INTEGER | NOT NULL; FK to product_variants.id |
| quantity | INTEGER | NOT NULL |
| added_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- UNIQUE (cart_id, variant_id)

## wishlists

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| user_id | INTEGER | NOT NULL; FK to users.id |
| product_id | INTEGER | NOT NULL; FK to products.id |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- UNIQUE (user_id, product_id)

## stock_reservations

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| user_id | INTEGER | NOT NULL; FK to users.id |
| variant_id | INTEGER | NOT NULL; FK to product_variants.id |
| flash_sale_item_id | INTEGER | nullable; FK to flash_sale_items.id |
| quantity | INTEGER | NOT NULL |
| status | VARCHAR(20) | NOT NULL; default 'active' |
| expires_at | TIMESTAMPTZ | NOT NULL |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CHECK (status IN ('active', 'converted', 'released', 'expired'))

## orders

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| order_number | VARCHAR(40) | NOT NULL |
| buyer_id | INTEGER | NOT NULL; FK to users.id |
| shipping_address | JSONB | NOT NULL |
| delivery_option | VARCHAR(20) | NOT NULL; default 'standard' |
| shipping_fee | NUMERIC(12,2) | NOT NULL; default 0 |
| coupon_id | INTEGER | nullable; FK to coupons.id |
| coupon_code | VARCHAR(40) | nullable |
| discount_amount | NUMERIC(12,2) | NOT NULL; default 0 |
| subtotal_amount | NUMERIC(12,2) | NOT NULL |
| tax_amount | NUMERIC(12,2) | NOT NULL; default 0 |
| total_amount | NUMERIC(12,2) | NOT NULL |
| payment_method | VARCHAR(20) | NOT NULL; default 'card' |
| payment_status | VARCHAR(25) | NOT NULL; default 'pending' |
| payment_reference | VARCHAR(100) | nullable |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |
| updated_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CHECK (delivery_option IN ('standard', 'express', 'same_day'))
- CHECK (payment_method IN ('card', 'wallet', 'cod'))
- CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded', 'partially_refunded'))

## vendor_orders

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| sub_order_number | VARCHAR(45) | NOT NULL |
| order_id | INTEGER | NOT NULL; FK to orders.id |
| vendor_id | INTEGER | NOT NULL; FK to vendors.id |
| status | VARCHAR(30) | NOT NULL; default 'placed' |
| subtotal_amount | NUMERIC(12,2) | NOT NULL |
| shipping_share | NUMERIC(12,2) | NOT NULL; default 0 |
| discount_share | NUMERIC(12,2) | NOT NULL; default 0 |
| commission_rate | NUMERIC(5,2) | NOT NULL |
| commission_amount | NUMERIC(12,2) | NOT NULL |
| net_vendor_earnings | NUMERIC(12,2) | NOT NULL |
| cancellation_reason | TEXT | nullable |
| cancelled_by | INTEGER | nullable; FK to users.id |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |
| updated_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CHECK (status IN (

## order_items

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| vendor_order_id | INTEGER | NOT NULL; FK to vendor_orders.id |
| product_id | INTEGER | NOT NULL; FK to products.id |
| variant_id | INTEGER | NOT NULL; FK to product_variants.id |
| flash_sale_item_id | INTEGER | nullable; FK to flash_sale_items.id |
| product_title | VARCHAR(200) | NOT NULL |
| variant_name | VARCHAR(120) | NOT NULL |
| sku | VARCHAR(80) | NOT NULL |
| unit_price | NUMERIC(12,2) | NOT NULL |
| quantity | INTEGER | NOT NULL |
| line_total | NUMERIC(12,2) | NOT NULL |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## order_status_history

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| vendor_order_id | INTEGER | NOT NULL; FK to vendor_orders.id |
| previous_status | VARCHAR(30) | nullable |
| new_status | VARCHAR(30) | NOT NULL |
| changed_by | INTEGER | nullable; FK to users.id |
| actor_role | VARCHAR(20) | nullable |
| note | TEXT | nullable |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## shipments

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| vendor_order_id | INTEGER | NOT NULL; FK to vendor_orders.id |
| carrier | VARCHAR(80) | NOT NULL |
| tracking_number | VARCHAR(100) | NOT NULL |
| tracking_url | TEXT | nullable |
| status | VARCHAR(30) | NOT NULL; default 'label_created' |
| estimated_delivery | TIMESTAMPTZ | nullable |
| shipped_at | TIMESTAMPTZ | nullable |
| delivered_at | TIMESTAMPTZ | nullable |
| updated_by | INTEGER | nullable; FK to users.id |
| updated_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CHECK (status IN ('label_created', 'in_transit', 'out_for_delivery', 'delivered', 'exception'))

## return_requests

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| vendor_order_id | INTEGER | NOT NULL; FK to vendor_orders.id |
| buyer_id | INTEGER | NOT NULL; FK to users.id |
| request_type | VARCHAR(20) | NOT NULL |
| reason | VARCHAR(120) | NOT NULL |
| description | TEXT | nullable |
| evidence_images | JSONB | NOT NULL; default '[]'::jsonb |
| status | VARCHAR(30) | NOT NULL; default 'requested' |
| resolution_note | TEXT | nullable |
| handled_by | INTEGER | nullable; FK to users.id |
| refund_amount | NUMERIC(12,2) | NOT NULL; default 0 |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |
| updated_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CHECK (status IN ('requested', 'approved', 'rejected', 'item_received', 'refunded', 'replacement_shipped'))

## return_status_history

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| return_request_id | INTEGER | NOT NULL; FK to return_requests.id |
| previous_status | VARCHAR(30) | nullable |
| new_status | VARCHAR(30) | NOT NULL |
| changed_by | INTEGER | nullable; FK to users.id |
| note | TEXT | nullable |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## disputes

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| vendor_order_id | INTEGER | NOT NULL; FK to vendor_orders.id |
| return_request_id | INTEGER | nullable; FK to return_requests.id |
| raised_by | INTEGER | NOT NULL; FK to users.id |
| against_vendor_id | INTEGER | NOT NULL; FK to vendors.id |
| category | VARCHAR(80) | NOT NULL |
| description | TEXT | NOT NULL |
| status | VARCHAR(30) | NOT NULL; default 'open' |
| resolution_note | TEXT | nullable |
| resolved_by | INTEGER | nullable; FK to users.id |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |
| updated_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CHECK (status IN ('open', 'under_review', 'resolved_buyer_favor', 'resolved_vendor_favor', 'closed'))

## payout_ledger

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| vendor_id | INTEGER | NOT NULL; FK to vendors.id |
| vendor_order_id | INTEGER | nullable; FK to vendor_orders.id |
| entry_type | VARCHAR(30) | NOT NULL |
| amount | NUMERIC(12,2) | NOT NULL |
| balance_after | NUMERIC(12,2) | NOT NULL |
| description | TEXT | NOT NULL |
| status | VARCHAR(20) | NOT NULL; default 'posted' |
| payout_reference | VARCHAR(100) | nullable |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CHECK (entry_type IN ('credit_sale', 'debit_commission', 'debit_refund', 'payout_withdrawal'))
- CHECK (status IN ('posted', 'requested', 'processing', 'paid', 'rejected'))

## reviews

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| product_id | INTEGER | NOT NULL; FK to products.id |
| buyer_id | INTEGER | NOT NULL; FK to users.id |
| vendor_order_id | INTEGER | NOT NULL; FK to vendor_orders.id |
| rating | INTEGER | NOT NULL |
| title | VARCHAR(150) | nullable |
| comment | TEXT | NOT NULL |
| is_verified_purchase | BOOLEAN | NOT NULL; default TRUE |
| moderation_status | VARCHAR(20) | NOT NULL; default 'published' |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |
| updated_at | TIMESTAMPTZ | NOT NULL; default NOW() |

Table constraints:

- CHECK (moderation_status IN ('published', 'flagged', 'hidden'))
- UNIQUE (product_id, buyer_id, vendor_order_id)

## product_views

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| user_id | INTEGER | nullable; FK to users.id |
| product_id | INTEGER | NOT NULL; FK to products.id |
| viewed_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## notifications

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| user_id | INTEGER | NOT NULL; FK to users.id |
| type | VARCHAR(50) | NOT NULL |
| title | VARCHAR(150) | NOT NULL |
| message | TEXT | NOT NULL |
| link | VARCHAR(255) | nullable |
| is_read | BOOLEAN | NOT NULL; default FALSE |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## chat_messages

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| vendor_order_id | INTEGER | NOT NULL; FK to vendor_orders.id |
| sender_id | INTEGER | NOT NULL; FK to users.id |
| sender_role | VARCHAR(20) | NOT NULL |
| message | TEXT | NOT NULL |
| is_read | BOOLEAN | NOT NULL; default FALSE |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## audit_logs

| Column | PostgreSQL type | Key/null/default |
|---|---|---|
| id | SERIAL | PK |
| actor_id | INTEGER | nullable; FK to users.id |
| actor_role | VARCHAR(20) | nullable |
| action | VARCHAR(100) | NOT NULL |
| entity_type | VARCHAR(60) | NOT NULL |
| entity_id | VARCHAR(60) | nullable |
| old_values | JSONB | nullable |
| new_values | JSONB | nullable |
| ip_address | VARCHAR(60) | nullable |
| created_at | TIMESTAMPTZ | NOT NULL; default NOW() |

## Indexes

- idx_users_role on users
- idx_users_email on users
- idx_user_addresses_user on user_addresses
- idx_vendors_status on vendors
- idx_vendors_slug on vendors
- idx_vendor_approval_vendor on vendor_approval_history
- idx_products_vendor on products
- idx_products_category on products
- idx_products_brand on products
- idx_products_moderation on products
- idx_products_search on products
- idx_product_images_product on product_images
- idx_variants_product on product_variants
- idx_variants_sku on product_variants
- idx_flash_items_variant on flash_sale_items
- idx_coupons_code on coupons
- idx_reservations_user_status on stock_reservations
- idx_reservations_expires on stock_reservations
- idx_orders_buyer on orders
- idx_orders_created on orders
- idx_vendor_orders_order on vendor_orders
- idx_vendor_orders_vendor on vendor_orders
- idx_vendor_orders_status on vendor_orders
- idx_order_items_vo on order_items
- idx_order_history_vo on order_status_history
- idx_returns_vo on return_requests
- idx_returns_status on return_requests
- idx_disputes_status on disputes
- idx_payout_ledger_vendor on payout_ledger
- idx_reviews_product on reviews
- idx_product_views_user on product_views
- idx_notifications_user_read on notifications
- idx_chat_messages_vo on chat_messages
- idx_audit_logs_entity on audit_logs
- idx_audit_logs_created on audit_logs

