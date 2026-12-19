const { EntitySchema } = require('typeorm');

const Category = new EntitySchema({
  "name": "Category",
  "tableName": "categories",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "name": {
      "type": "varchar",
      "length": 100
    },
    "slug": {
      "type": "varchar",
      "length": 120
    },
    "parent_id": {
      "type": "int",
      "nullable": true
    },
    "description": {
      "type": "text",
      "nullable": true
    },
    "image_url": {
      "type": "text",
      "nullable": true
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});
const Brand = new EntitySchema({
  "name": "Brand",
  "tableName": "brands",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "name": {
      "type": "varchar",
      "length": 100
    },
    "slug": {
      "type": "varchar",
      "length": 120
    },
    "logo_url": {
      "type": "text",
      "nullable": true
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});
const Tag = new EntitySchema({
  "name": "Tag",
  "tableName": "tags",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "name": {
      "type": "varchar",
      "length": 60
    },
    "slug": {
      "type": "varchar",
      "length": 80
    }
  }
});
const Product = new EntitySchema({
  "name": "Product",
  "tableName": "products",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "vendor_id": {
      "type": "int"
    },
    "category_id": {
      "type": "int"
    },
    "brand_id": {
      "type": "int",
      "nullable": true
    },
    "title": {
      "type": "varchar",
      "length": 200
    },
    "slug": {
      "type": "varchar",
      "length": 220
    },
    "description": {
      "type": "text"
    },
    "attributes_summary": {
      "type": "jsonb"
    },
    "moderation_status": {
      "type": "varchar",
      "length": 20
    },
    "moderation_note": {
      "type": "text",
      "nullable": true
    },
    "is_active": {
      "type": "boolean"
    },
    "avg_rating": {
      "type": "numeric",
      "precision": 3,
      "scale": 2
    },
    "review_count": {
      "type": "int"
    },
    "total_sold": {
      "type": "int"
    },
    "created_at": {
      "type": "timestamptz"
    },
    "updated_at": {
      "type": "timestamptz"
    }
  }
});
const ProductTag = new EntitySchema({
  "name": "ProductTag",
  "tableName": "product_tags",
  "columns": {
    "product_id": {
      "type": "int",
      "primary": true
    },
    "tag_id": {
      "type": "int",
      "primary": true
    }
  }
});
const ProductImage = new EntitySchema({
  "name": "ProductImage",
  "tableName": "product_images",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "product_id": {
      "type": "int"
    },
    "image_url": {
      "type": "text"
    },
    "alt_text": {
      "type": "varchar",
      "length": 200,
      "nullable": true
    },
    "is_primary": {
      "type": "boolean"
    },
    "sort_order": {
      "type": "int"
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});
const ProductVariant = new EntitySchema({
  "name": "ProductVariant",
  "tableName": "product_variants",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "product_id": {
      "type": "int"
    },
    "sku": {
      "type": "varchar",
      "length": 80
    },
    "variant_name": {
      "type": "varchar",
      "length": 120
    },
    "attributes": {
      "type": "jsonb"
    },
    "price": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "compare_at_price": {
      "type": "numeric",
      "precision": 12,
      "scale": 2,
      "nullable": true
    },
    "stock_quantity": {
      "type": "int"
    },
    "reserved_quantity": {
      "type": "int"
    },
    "low_stock_threshold": {
      "type": "int"
    },
    "is_active": {
      "type": "boolean"
    },
    "created_at": {
      "type": "timestamptz"
    },
    "updated_at": {
      "type": "timestamptz"
    }
  }
});

module.exports = { Category, Brand, Tag, Product, ProductTag, ProductImage, ProductVariant };
