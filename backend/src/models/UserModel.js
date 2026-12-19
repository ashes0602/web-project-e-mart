const { EntitySchema } = require('typeorm');

const User = new EntitySchema({
  "name": "User",
  "tableName": "users",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "full_name": {
      "type": "varchar",
      "length": 120
    },
    "email": {
      "type": "varchar",
      "length": 180
    },
    "password_hash": {
      "type": "text"
    },
    "phone": {
      "type": "varchar",
      "length": 30,
      "nullable": true
    },
    "role": {
      "type": "varchar",
      "length": 20
    },
    "avatar_url": {
      "type": "text",
      "nullable": true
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
const UserAddress = new EntitySchema({
  "name": "UserAddress",
  "tableName": "user_addresses",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "user_id": {
      "type": "int"
    },
    "label": {
      "type": "varchar",
      "length": 50
    },
    "recipient_name": {
      "type": "varchar",
      "length": 120
    },
    "phone": {
      "type": "varchar",
      "length": 30
    },
    "street_line1": {
      "type": "varchar",
      "length": 200
    },
    "street_line2": {
      "type": "varchar",
      "length": 200,
      "nullable": true
    },
    "city": {
      "type": "varchar",
      "length": 100
    },
    "state": {
      "type": "varchar",
      "length": 100
    },
    "postal_code": {
      "type": "varchar",
      "length": 30
    },
    "country": {
      "type": "varchar",
      "length": 80
    },
    "is_default": {
      "type": "boolean"
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});

module.exports = { User, UserAddress };
