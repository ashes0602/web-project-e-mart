const { EntitySchema } = require('typeorm');

const ReturnRequest = new EntitySchema({
  "name": "ReturnRequest",
  "tableName": "return_requests",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "vendor_order_id": {
      "type": "int"
    },
    "buyer_id": {
      "type": "int"
    },
    "request_type": {
      "type": "varchar",
      "length": 20
    },
    "reason": {
      "type": "varchar",
      "length": 120
    },
    "description": {
      "type": "text",
      "nullable": true
    },
    "evidence_images": {
      "type": "jsonb"
    },
    "status": {
      "type": "varchar",
      "length": 30
    },
    "resolution_note": {
      "type": "text",
      "nullable": true
    },
    "handled_by": {
      "type": "int",
      "nullable": true
    },
    "refund_amount": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "created_at": {
      "type": "timestamptz"
    },
    "updated_at": {
      "type": "timestamptz"
    }
  }
});
const ReturnStatusHistory = new EntitySchema({
  "name": "ReturnStatusHistory",
  "tableName": "return_status_history",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "return_request_id": {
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
    "note": {
      "type": "text",
      "nullable": true
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});
const Dispute = new EntitySchema({
  "name": "Dispute",
  "tableName": "disputes",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "vendor_order_id": {
      "type": "int"
    },
    "return_request_id": {
      "type": "int",
      "nullable": true
    },
    "raised_by": {
      "type": "int"
    },
    "against_vendor_id": {
      "type": "int"
    },
    "category": {
      "type": "varchar",
      "length": 80
    },
    "description": {
      "type": "text"
    },
    "status": {
      "type": "varchar",
      "length": 30
    },
    "resolution_note": {
      "type": "text",
      "nullable": true
    },
    "resolved_by": {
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
const PayoutLedger = new EntitySchema({
  "name": "PayoutLedger",
  "tableName": "payout_ledger",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "vendor_id": {
      "type": "int"
    },
    "vendor_order_id": {
      "type": "int",
      "nullable": true
    },
    "entry_type": {
      "type": "varchar",
      "length": 30
    },
    "amount": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "balance_after": {
      "type": "numeric",
      "precision": 12,
      "scale": 2
    },
    "description": {
      "type": "text"
    },
    "status": {
      "type": "varchar",
      "length": 20
    },
    "payout_reference": {
      "type": "varchar",
      "length": 100,
      "nullable": true
    },
    "created_at": {
      "type": "timestamptz"
    }
  }
});

module.exports = { ReturnRequest, ReturnStatusHistory, Dispute, PayoutLedger };
