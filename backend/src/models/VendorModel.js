const { EntitySchema } = require('typeorm');

const Vendor = new EntitySchema({
  "name": "Vendor",
  "tableName": "vendors",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "user_id": {
      "type": "int"
    },
    "store_name": {
      "type": "varchar",
      "length": 150
    },
    "slug": {
      "type": "varchar",
      "length": 160
    },
    "description": {
      "type": "text",
      "nullable": true
    },
    "logo_url": {
      "type": "text",
      "nullable": true
    },
    "banner_url": {
      "type": "text",
      "nullable": true
    },
    "business_reg_no": {
      "type": "varchar",
      "length": 100,
      "nullable": true
    },
    "tax_id": {
      "type": "varchar",
      "length": 100,
      "nullable": true
    },
    "bank_account_title": {
      "type": "varchar",
      "length": 150,
      "nullable": true
    },
    "bank_iban": {
      "type": "varchar",
      "length": 60,
      "nullable": true
    },
    "verification_doc_url": {
      "type": "text",
      "nullable": true
    },
    "status": {
      "type": "varchar",
      "length": 20
    },
    "commission_rate": {
      "type": "numeric",
      "precision": 5,
      "scale": 2
    },
    "rejection_reason": {
      "type": "text",
      "nullable": true
    },
    "verified_at": {
      "type": "timestamptz",
      "nullable": true
    },
    "approved_by": {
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
const VendorApprovalHistory = new EntitySchema({
  "name": "VendorApprovalHistory",
  "tableName": "vendor_approval_history",
  "columns": {
    "id": {
      "type": "int",
      "primary": true,
      "generated": "increment"
    },
    "vendor_id": {
      "type": "int"
    },
    "previous_status": {
      "type": "varchar",
      "length": 20,
      "nullable": true
    },
    "new_status": {
      "type": "varchar",
      "length": 20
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

module.exports = { Vendor, VendorApprovalHistory };
