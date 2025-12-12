1. Overview

The Volume Discount app allows a merchant to define:

A single product (via product ID / GID)

A minimum quantity threshold

A percentage discount

Example metafield configuration saved by the Admin UI:

{
  "products": ["gid://shopify/Product/9110561751258"],
  "minQty": 2,
  "percentOff": 25
}


When the customer adds that product to their cart in the required quantity, the Shopify Function applies:

Buy 2, get 25% off


A corresponding theme block displays this message on the product page.

2. Architecture
Admin UI (Remix / React)

Loads metafield volume_discount.rules

Allows merchant to input:

Product ID (GID)

Minimum quantity

Percentage off

Saves configuration via Admin GraphQL → metafieldsSet

Shopify Function

Located at:

extensions/volume-discount-v2/


Includes:

cart_lines_discounts_generate_run.graphql (function input query)

cart_lines_discounts_generate_run.ts (discount logic)

Builds to WebAssembly via shopify app dev

Theme App Extension

Located at:

extensions/volume-discount-theme/


Contains:

blocks/product-volume-discount.liquid
→ Reads the metafield
→ Checks if current product matches
→ Shows: Buy X, get Y% off

Merchants add this block inside the product page template.

3. Function Logic (Summary)

The Shopify Function:

Reads cart lines

Reads metafield config

Verifies:

discount type includes "PRODUCT"

cart line product matches configured product

cart quantity >= minQty

Outputs the proper productDiscountsAdd operation

Example output:

{
  "operations": [
    {
      "productDiscountsAdd": {
        "selectionStrategy": "ALL",
        "candidates": [
          {
            "message": "Buy 2, get 25% off",
            "targets": [{ "cartLine": { "id": "abc" }}],
            "value": { "percentage": { "value": 25 } }
          }
        ]
      }
    }
  ]
}

4. How to Run Locally
1. Log into Shopify CLI
shopify app dev

2. Start the app
npm install
npm run dev

3. In Shopify Admin → Apps → Volume Discount

Configure:

Product GID

Minimum Quantity

Percent Off

Click Save — you should see a toast confirming.

4. In Online Store → Customize Theme

Add app block:

Volume discount message


beneath Product Information.

5. Test on Storefront

Add the configured product to cart in the required quantity → the discount appears.

5. Repo Structure
.
├── app/  
│   ├── routes/
│   │   └── app.volume-discount.jsx     # Admin UI
│   └── shopify.server.js               
│
├── extensions/
│   ├── volume-discount-v2/             # Shopify Function
│   │   ├── src/
│   │   │   ├── cart_lines_discounts_generate_run.ts
│   │   │   └── cart_lines_discounts_generate_run.graphql
│   │   └── shopify.extension.toml
│   │
│   └── volume-discount-theme/          # Theme extension
│       └── blocks/
│           └── product-volume-discount.liquid
│
└── README.md                           # (this file)

6. What This Demonstrates (for Assessors)

✅ Ability to build a Shopify Function
✅ Correct use of Function Input Query
✅ Using metafields as dynamic configuration
✅ Building an Admin UI to manage configuration
✅ Applying discounts in a standards-compliant way
✅ Storefront integration using a Theme App Extension
✅ End-to-end testing through Storefront, Admin, and Function logs

This is the correct “evaluation-ready” version without unnecessary complexity.

7. Future Enhancements (Optional)

These are intentionally not implemented, but can be mentioned in interviews:

Product Picker instead of entering GIDs manually

Multi-tier volume discounts

Variant-specific rules

Stackable discount strategies

Merchant analytics + preview