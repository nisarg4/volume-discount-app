export const VOLUME_DISCOUNT_QUERY = `#graphql
  query VolumeDiscountConfig {
    shop {
      id
      metafield(namespace: "volume_discount", key: "rules") {
        value
      }
    }
  }
`;

export const VOLUME_DISCOUNT_MUTATION = `#graphql
  mutation VolumeDiscountSave($shopId: ID!, $rules: String!) {
    metafieldsSet(
      metafields: [
        {
          ownerId: $shopId
          namespace: "volume_discount"
          key: "rules"
          type: "json"
          value: $rules
        }
      ]
    ) {
      metafields {
        id
      }
      userErrors {
        field
        message
      }
    }
  }
`;
