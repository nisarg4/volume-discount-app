import { useEffect } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";

// ---------- Loader: read existing metafield ----------
export async function loader({ request }) {
  const { admin } = await authenticate.admin(request);

  const response = await admin.graphql(`#graphql
    query VolumeDiscountConfig {
      shop {
        metafield(namespace: "volume_discount", key: "rules") {
          value
        }
      }
    }
  `);

  const json = await response.json();
  const metafield = json?.data?.shop?.metafield;

  let config = {
    products: [],
    minQty: 2,
    percentOff: 10,
  };

  if (metafield && metafield.value) {
    try {
      const parsed = JSON.parse(metafield.value);
      config = {
        products: parsed.products ?? [],
        minQty: parsed.minQty ?? 2,
        percentOff: parsed.percentOff ?? 10,
      };
    } catch (e) {
      // bad JSON → keep defaults
    }
  }

  return config;
}

// ---------- Action: save metafield ----------
export async function action({ request }) {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();

  const productIdsString = formData.get("productIds") || "";
  const percentOffRaw = formData.get("percentOff") || "10";

  const products = productIdsString
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const percentOff = Number(percentOffRaw);
  const minQty = 2;

  const config = {
    products,
    minQty,
    percentOff,
  };

  // Get shop ID
  const shopResp = await admin.graphql(`#graphql
    query ShopId {
      shop {
        id
      }
    }
  `);
  const shopJson = await shopResp.json();
  const shopId = shopJson.data.shop.id;

  // Save metafield
  const saveResp = await admin.graphql(
    `#graphql
    mutation SaveVolumeDiscountConfig($ownerId: ID!, $value: String!) {
      metafieldsSet(metafields: [
        {
          ownerId: $ownerId
          namespace: "volume_discount"
          key: "rules"
          type: "json"
          value: $value
        }
      ]) {
        userErrors {
          field
          message
        }
      }
    }
  `,
    {
      variables: {
        ownerId: shopId,
        value: JSON.stringify(config),
      },
    },
  );

  const saveJson = await saveResp.json();
  const userErrors = saveJson?.data?.metafieldsSet?.userErrors ?? [];

  if (userErrors.length > 0) {
    // surface error to the UI if needed
    return {
      ok: false,
      errors: userErrors,
    };
  }

  return {
    ok: true,
    config,
  };
}

// ---------- UI ----------
export default function VolumeDiscountPage() {
  const initialConfig = useLoaderData();
  const fetcher = useFetcher();
  const shopify = useAppBridge();

  const isSaving = fetcher.state === "submitting";

  useEffect(() => {
    if (fetcher.data?.ok) {
      shopify.toast.show("Volume discount config saved");
    } else if (fetcher.data?.errors?.length) {
      shopify.toast.show("Failed to save config", { isError: true });
      console.error("metafieldsSet errors", fetcher.data.errors);
    }
  }, [fetcher.data, shopify]);

  return (
    <s-page heading="Volume discount config">
      <s-section>
        <s-paragraph>
          Configure which products get the automatic{" "}
          <b>“Buy 2, get X% off”</b> discount.
        </s-paragraph>

        <fetcher.Form method="post">
          <s-block-stack gap="base">
            <s-text-field
              label="Product IDs (GIDs, comma-separated)"
              name="productIds"
              helpText='Example: gid://shopify/Product/123, gid://shopify/Product/456'
              defaultValue={(initialConfig.products || []).join(", ")}
            />

            <s-text-field
              label="Percent off"
              type="number"
              name="percentOff"
              min="1"
              max="80"
              defaultValue={initialConfig.percentOff ?? 10}
            />

            <s-text-field
              label="Minimum quantity"
              type="number"
              name="minQtyDisplay"
              value="2"
              disabled
              helpText="Hard-coded to 2 for this exercise."
            />

            <s-button
            type="submit"
            {...(isSaving ? {loading: true} : {})}
          > 
              Save
            </s-button>
          </s-block-stack>
        </fetcher.Form>
      </s-section>
    </s-page>
  );
}

// Keep headers boundary
export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};





/**<s-button
            type="submit"
            {...(isSaving ? {loading: true} : {})}
          > */