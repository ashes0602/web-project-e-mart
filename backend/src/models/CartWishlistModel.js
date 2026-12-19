const { EntitySchema } = require('typeorm');

const Cart = new EntitySchema({
  "name": "Cart",
  "tableName": "carts",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "user_id": {
      "type": "int"
    },
    "updated_at": {
      "type": "timestamptz"
    }
  }
});
const CartItem = new EntitySchema({
  "name": "CartItem",
  "tableName": "cart_items",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "cart_id": {
      "type": "int"
    },
    "variant_id": {
      "type": "int"
    },
    "quantity": {
      "type": "int"
    },
    "added_at": {
      "type": "timestamptz"
    }
  }
});
const Wishlist = new EntitySchema({
  "name": "Wishlist",
  "tableName": "wishlists",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "user_id": {
      "type": "int"
    },
    "product_id": {
      "type": "int"
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});
const StockReservation = new EntitySchema({
  "name": "StockReservation",
  "tableName": "stock_reservations",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "user_id": {
      "type": "int"
    },
    "variant_id": {
      "type": "int"
    },
    "flash_sale_item_id": {
      "type": "int",
      "nullable": true
    },
    "quantity": {
      "type": "int"
    },
    "status": {
      "type": "varchar",
      "length": 20
    },
    "expires_at": {
      "type": "timestamptz"
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});

module.exports = { Cart, CartItem, Wishlist, StockReservation };
