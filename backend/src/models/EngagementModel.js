const { EntitySchema } = require('typeorm');

const Review = new EntitySchema({
  "name": "Review",
  "tableName": "reviews",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "product_id": {
      "type": "int"
    },
    "buyer_id": {
      "type": "int"
    },
    "vendor_order_id": {
      "type": "int"
    },
    "rating": {
      "type": "int"
    },
    "title": {
      "type": "varchar",
      "length": 150,
      "nullable": true
    },
    "comment": {
      "type": "text"
    },
    "is_verified_purchase": {
      "type": "boolean"
    },
    "moderation_status": {
      "type": "varchar",
      "length": 20
    },
    "created_at": {
      "type": "timestamptz"
    },
    "updated_at": {
      "type": "timestamptz"
    }
  }
});
const ProductView = new EntitySchema({
  "name": "ProductView",
  "tableName": "product_views",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "user_id": {
      "type": "int",
      "nullable": true
    },
    "product_id": {
      "type": "int"
    },
    "viewed_at": {
      "type": "timestamptz"
    }
  }
});
const Notification = new EntitySchema({
  "name": "Notification",
  "tableName": "notifications",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "user_id": {
      "type": "int"
    },
    "type": {
      "type": "varchar",
      "length": 50
    },
    "title": {
      "type": "varchar",
      "length": 150
    },
    "message": {
      "type": "text"
    },
    "link": {
      "type": "varchar",
      "length": 255,
      "nullable": true
    },
    "is_read": {
      "type": "boolean"
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});
const ChatMessage = new EntitySchema({
  "name": "ChatMessage",
  "tableName": "chat_messages",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "vendor_order_id": {
      "type": "int"
    },
    "sender_id": {
      "type": "int"
    },
    "sender_role": {
      "type": "varchar",
      "length": 20
    },
    "message": {
      "type": "text"
    },
    "is_read": {
      "type": "boolean"
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});
const AuditLog = new EntitySchema({
  "name": "AuditLog",
  "tableName": "audit_logs",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "actor_id": {
      "type": "int",
      "nullable": true
    },
    "actor_role": {
      "type": "varchar",
      "length": 20,
      "nullable": true
    },
    "action": {
      "type": "varchar",
      "length": 100
    },
    "entity_type": {
      "type": "varchar",
      "length": 60
    },
    "entity_id": {
      "type": "varchar",
      "length": 60,
      "nullable": true
    },
    "old_values": {
      "type": "jsonb",
      "nullable": true
    },
    "new_values": {
      "type": "jsonb",
      "nullable": true
    },
    "ip_address": {
      "type": "varchar",
      "length": 60,
      "nullable": true
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});

module.exports = { Review, ProductView, Notification, ChatMessage, AuditLog };
