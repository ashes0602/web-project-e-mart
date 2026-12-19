# MarketSphere Entity Relationship Diagram

~~~mermaid
erDiagram
  users {
    int id PK
  }
  user_addresses {
    int id PK
  }
  vendors {
    int id PK
  }
  vendor_approval_history {
    int id PK
  }
  categories {
    int id PK
  }
  brands {
    int id PK
  }
  tags {
    int id PK
  }
  products {
    int id PK
  }
  product_tags {
    int id PK
  }
  product_images {
    int id PK
  }
  product_variants {
    int id PK
  }
  flash_sales {
    int id PK
  }
  flash_sale_items {
    int id PK
  }
  coupons {
    int id PK
  }
  carts {
    int id PK
  }
  cart_items {
    int id PK
  }
  wishlists {
    int id PK
  }
  stock_reservations {
    int id PK
  }
  orders {
    int id PK
  }
  vendor_orders {
    int id PK
  }
  order_items {
    int id PK
  }
  order_status_history {
    int id PK
  }
  shipments {
    int id PK
  }
  return_requests {
    int id PK
  }
  return_status_history {
    int id PK
  }
  disputes {
    int id PK
  }
  payout_ledger {
    int id PK
  }
  reviews {
    int id PK
  }
  product_views {
    int id PK
  }
  notifications {
    int id PK
  }
  chat_messages {
    int id PK
  }
  audit_logs {
    int id PK
  }
  users ||--o{ user_addresses : user_id
  users ||--o| vendors : user_id
  users ||--o{ vendors : approved_by
  vendors ||--o{ vendor_approval_history : vendor_id
  users ||--o{ vendor_approval_history : changed_by
  categories ||--o{ categories : parent_id
  vendors ||--o{ products : vendor_id
  categories ||--o{ products : category_id
  brands ||--o{ products : brand_id
  products ||--o{ product_tags : product_id
  tags ||--o{ product_tags : tag_id
  products ||--o{ product_images : product_id
  products ||--o{ product_variants : product_id
  users ||--o{ flash_sales : created_by
  flash_sales ||--o{ flash_sale_items : flash_sale_id
  product_variants ||--o{ flash_sale_items : variant_id
  vendors ||--o{ coupons : vendor_id
  users ||--o| carts : user_id
  carts ||--o{ cart_items : cart_id
  product_variants ||--o{ cart_items : variant_id
  users ||--o{ wishlists : user_id
  products ||--o{ wishlists : product_id
  users ||--o{ stock_reservations : user_id
  product_variants ||--o{ stock_reservations : variant_id
  flash_sale_items ||--o{ stock_reservations : flash_sale_item_id
  users ||--o{ orders : buyer_id
  coupons ||--o{ orders : coupon_id
  orders ||--o{ vendor_orders : order_id
  vendors ||--o{ vendor_orders : vendor_id
  users ||--o{ vendor_orders : cancelled_by
  vendor_orders ||--o{ order_items : vendor_order_id
  products ||--o{ order_items : product_id
  product_variants ||--o{ order_items : variant_id
  flash_sale_items ||--o{ order_items : flash_sale_item_id
  vendor_orders ||--o{ order_status_history : vendor_order_id
  users ||--o{ order_status_history : changed_by
  vendor_orders ||--o| shipments : vendor_order_id
  users ||--o{ shipments : updated_by
  vendor_orders ||--o{ return_requests : vendor_order_id
  users ||--o{ return_requests : buyer_id
  users ||--o{ return_requests : handled_by
  return_requests ||--o{ return_status_history : return_request_id
  users ||--o{ return_status_history : changed_by
  vendor_orders ||--o{ disputes : vendor_order_id
  return_requests ||--o{ disputes : return_request_id
  users ||--o{ disputes : raised_by
  vendors ||--o{ disputes : against_vendor_id
  users ||--o{ disputes : resolved_by
  vendors ||--o{ payout_ledger : vendor_id
  vendor_orders ||--o{ payout_ledger : vendor_order_id
  products ||--o{ reviews : product_id
  users ||--o{ reviews : buyer_id
  vendor_orders ||--o{ reviews : vendor_order_id
  users ||--o{ product_views : user_id
  products ||--o{ product_views : product_id
  users ||--o{ notifications : user_id
  vendor_orders ||--o{ chat_messages : vendor_order_id
  users ||--o{ chat_messages : sender_id
  users ||--o{ audit_logs : actor_id
~~~

Relationship cardinalities come from the foreign keys and uniqueness constraints in schema.sql. Composite keys are documented in the data dictionary.
