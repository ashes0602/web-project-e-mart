const { EntitySchema } = require('typeorm');

const FlashSale = new EntitySchema({
  "name": "FlashSale",
  "tableName": "flash_sales",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "title": {
      "type": "varchar",
      "length": 150
    },
    "description": {
      "type": "text",
      "nullable": true
    },
    "starts_at": {
      "type": "timestamptz"
    },
    "ends_at": {
      "type": "timestamptz"
    },
    "is_active": {
      "type": "boolean"
    },
    "created_by": {
      "type": "int",
      "nullable": true
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});
const FlashSaleItem = new EntitySchema({
  "name": "FlashSaleItem",
  "tableName": "flash_sale_items",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "flash_sale_id": {
      "type": "int"
    },
    "variant_id": {
      "type": "int"
    },
    "flash_price": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "allocated_stock": {
      "type": "int"
    },
    "sold_count": {
      "type": "int"
    }
  }
});
const Coupon = new EntitySchema({
  "name": "Coupon",
  "tableName": "coupons",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "code": {
      "type": "varchar",
      "length": 40
    },
    "vendor_id": {
      "type": "int",
      "nullable": true
    },
    "discount_type": {
      "type": "varchar",
      "length": 20
    },
    "discount_value": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "min_order_amount": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "max_discount_amount": {
      "type": "numeric",
      "precision": 12,
      "scale": 2,
      "nullable": true
    },
    "usage_limit": {
      "type": "int",
      "nullable": true
    },
    "used_count": {
      "type": "int"
    },
    "starts_at": {
      "type": "timestamptz"
    },
    "expires_at": {
      "type": "timestamptz"
    },
    "is_active": {
      "type": "boolean"
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});

module.exports = { FlashSale, FlashSaleItem, Coupon };
