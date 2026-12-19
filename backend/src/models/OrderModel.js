const { EntitySchema } = require('typeorm');

const Order = new EntitySchema({
  "name": "Order",
  "tableName": "orders",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "order_number": {
      "type": "varchar",
      "length": 40
    },
    "buyer_id": {
      "type": "int"
    },
    "shipping_address": {
      "type": "jsonb"
    },
    "delivery_option": {
      "type": "varchar",
      "length": 20
    },
    "shipping_fee": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "coupon_id": {
      "type": "int",
      "nullable": true
    },
    "coupon_code": {
      "type": "varchar",
      "length": 40,
      "nullable": true
    },
    "discount_amount": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "subtotal_amount": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "tax_amount": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "total_amount": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "payment_method": {
      "type": "varchar",
      "length": 20
    },
    "payment_status": {
      "type": "varchar",
      "length": 25
    },
    "payment_reference": {
      "type": "varchar",
      "length": 100,
      "nullable": true
    },
    "created_at": {
      "type": "timestamptz"
    },
    "updated_at": {
      "type": "timestamptz"
    }
  }
});
const VendorOrder = new EntitySchema({
  "name": "VendorOrder",
  "tableName": "vendor_orders",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "sub_order_number": {
      "type": "varchar",
      "length": 45
    },
    "order_id": {
      "type": "int"
    },
    "vendor_id": {
      "type": "int"
    },
    "status": {
      "type": "varchar",
      "length": 30
    },
    "subtotal_amount": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "shipping_share": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "discount_share": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "commission_rate": {
      "type": "numeric",
      "precision": 5,
      "scale": 2
    },
    "commission_amount": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "net_vendor_earnings": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "cancellation_reason": {
      "type": "text",
      "nullable": true
    },
    "cancelled_by": {
      "type": "int",
      "nullable": true
    },
    "created_at": {
      "type": "timestamptz"
    },
    "updated_at": {
      "type": "timestamptz"
    }
  }
});
const OrderItem = new EntitySchema({
  "name": "OrderItem",
  "tableName": "order_items",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "vendor_order_id": {
      "type": "int"
    },
    "product_id": {
      "type": "int"
    },
    "variant_id": {
      "type": "int"
    },
    "flash_sale_item_id": {
      "type": "int",
      "nullable": true
    },
    "product_title": {
      "type": "varchar",
      "length": 200
    },
    "variant_name": {
      "type": "varchar",
      "length": 120
    },
    "sku": {
      "type": "varchar",
      "length": 80
    },
    "unit_price": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "quantity": {
      "type": "int"
    },
    "line_total": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});
const OrderStatusHistory = new EntitySchema({
  "name": "OrderStatusHistory",
  "tableName": "order_status_history",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "vendor_order_id": {
      "type": "int"
    },
    "previous_status": {
      "type": "varchar",
      "length": 30,
      "nullable": true
    },
    "new_status": {
      "type": "varchar",
      "length": 30
    },
    "changed_by": {
      "type": "int",
      "nullable": true
    },
    "actor_role": {
      "type": "varchar",
      "length": 20,
      "nullable": true
    },
    "note": {
      "type": "text",
      "nullable": true
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});
const Shipment = new EntitySchema({
  "name": "Shipment",
  "tableName": "shipments",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "vendor_order_id": {
      "type": "int"
    },
    "carrier": {
      "type": "varchar",
      "length": 80
    },
    "tracking_number": {
      "type": "varchar",
      "length": 100
    },
    "tracking_url": {
      "type": "text",
      "nullable": true
    },
    "status": {
      "type": "varchar",
      "length": 30
    },
    "estimated_delivery": {
      "type": "timestamptz",
      "nullable": true
    },
    "shipped_at": {
      "type": "timestamptz",
      "nullable": true
    },
    "delivered_at": {
      "type": "timestamptz",
      "nullable": true
    },
    "updated_by": {
      "type": "int",
      "nullable": true
    },
    "updated_at": {
      "type": "timestamptz"
    }
  }
});

module.exports = { Order, VendorOrder, OrderItem, OrderStatusHistory, Shipment };
