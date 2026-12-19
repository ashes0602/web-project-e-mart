function manyToOne(target, column, nullable = false) {
  return {
    type: 'many-to-one',
    target,
    joinColumn: { name: column, referencedColumnName: 'id' },
    nullable,
  };
}

function oneToOne(target, column, nullable = false) {
  return {
    type: 'one-to-one',
    target,
    joinColumn: { name: column, referencedColumnName: 'id' },
    nullable,
  };
}

module.exports = {
  UserAddress: { user: manyToOne('User', 'user_id') },
  Vendor: {
    user: oneToOne('User', 'user_id'),
    approvedBy: manyToOne('User', 'approved_by', true),
  },
  VendorApprovalHistory: {
    vendor: manyToOne('Vendor', 'vendor_id'),
    changedBy: manyToOne('User', 'changed_by', true),
  },
  Category: { parent: manyToOne('Category', 'parent_id', true) },
  Product: {
    vendor: manyToOne('Vendor', 'vendor_id'),
    category: manyToOne('Category', 'category_id'),
    brand: manyToOne('Brand', 'brand_id', true),
  },
  ProductTag: {
    product: manyToOne('Product', 'product_id'),
    tag: manyToOne('Tag', 'tag_id'),
  },
  ProductImage: { product: manyToOne('Product', 'product_id') },
  ProductVariant: { product: manyToOne('Product', 'product_id') },
  FlashSale: { createdBy: manyToOne('User', 'created_by', true) },
  FlashSaleItem: {
    flashSale: manyToOne('FlashSale', 'flash_sale_id'),
    variant: manyToOne('ProductVariant', 'variant_id'),
  },
  Coupon: { vendor: manyToOne('Vendor', 'vendor_id', true) },
  Cart: { user: oneToOne('User', 'user_id') },
  CartItem: {
    cart: manyToOne('Cart', 'cart_id'),
    variant: manyToOne('ProductVariant', 'variant_id'),
  },
  Wishlist: {
    user: manyToOne('User', 'user_id'),
    product: manyToOne('Product', 'product_id'),
  },
  StockReservation: {
    user: manyToOne('User', 'user_id'),
    variant: manyToOne('ProductVariant', 'variant_id'),
    flashSaleItem: manyToOne('FlashSaleItem', 'flash_sale_item_id', true),
  },
  Order: {
    buyer: manyToOne('User', 'buyer_id'),
    coupon: manyToOne('Coupon', 'coupon_id', true),
  },
  VendorOrder: {
    order: manyToOne('Order', 'order_id'),
    vendor: manyToOne('Vendor', 'vendor_id'),
    cancelledBy: manyToOne('User', 'cancelled_by', true),
  },
  OrderItem: {
    vendorOrder: manyToOne('VendorOrder', 'vendor_order_id'),
    product: manyToOne('Product', 'product_id'),
    variant: manyToOne('ProductVariant', 'variant_id'),
    flashSaleItem: manyToOne('FlashSaleItem', 'flash_sale_item_id', true),
  },
  OrderStatusHistory: {
    vendorOrder: manyToOne('VendorOrder', 'vendor_order_id'),
    changedBy: manyToOne('User', 'changed_by', true),
  },
  Shipment: {
    vendorOrder: oneToOne('VendorOrder', 'vendor_order_id'),
    updatedBy: manyToOne('User', 'updated_by', true),
  },
  ReturnRequest: {
    vendorOrder: manyToOne('VendorOrder', 'vendor_order_id'),
    buyer: manyToOne('User', 'buyer_id'),
    handledBy: manyToOne('User', 'handled_by', true),
  },
  ReturnStatusHistory: {
    returnRequest: manyToOne('ReturnRequest', 'return_request_id'),
    changedBy: manyToOne('User', 'changed_by', true),
  },
  Dispute: {
    vendorOrder: manyToOne('VendorOrder', 'vendor_order_id'),
    returnRequest: manyToOne('ReturnRequest', 'return_request_id', true),
    raisedBy: manyToOne('User', 'raised_by'),
    againstVendor: manyToOne('Vendor', 'against_vendor_id'),
    resolvedBy: manyToOne('User', 'resolved_by', true),
  },
  PayoutLedger: {
    vendor: manyToOne('Vendor', 'vendor_id'),
    vendorOrder: manyToOne('VendorOrder', 'vendor_order_id', true),
  },
  Review: {
    product: manyToOne('Product', 'product_id'),
    buyer: manyToOne('User', 'buyer_id'),
    vendorOrder: manyToOne('VendorOrder', 'vendor_order_id'),
  },
  ProductView: {
    user: manyToOne('User', 'user_id', true),
    product: manyToOne('Product', 'product_id'),
  },
  Notification: { user: manyToOne('User', 'user_id') },
  ChatMessage: {
    vendorOrder: manyToOne('VendorOrder', 'vendor_order_id'),
    sender: manyToOne('User', 'sender_id'),
  },
  AuditLog: { actor: manyToOne('User', 'actor_id', true) },
};
