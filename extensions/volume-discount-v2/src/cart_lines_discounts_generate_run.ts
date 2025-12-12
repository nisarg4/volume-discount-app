import {
  CartInput,
  CartLinesDiscountsGenerateRunResult,
  ProductDiscountSelectionStrategy,
} from "../generated/api";

type VolumeDiscountConfig = {
  products: string[];
  minQty: number;
  percentOff: number;
};

const EMPTY_RESULT: CartLinesDiscountsGenerateRunResult = {
  operations: [],
};

function parseConfig(input: CartInput): VolumeDiscountConfig | null {
  const raw =
    input.shop?.metafield?.value && String(input.shop.metafield.value).trim();

  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as VolumeDiscountConfig;

    if (
      !Array.isArray(parsed.products) ||
      typeof parsed.percentOff !== "number" ||
      parsed.percentOff <= 0 ||
      parsed.percentOff > 80
    ) {
      return null;
    }

    // For this task minQty is always 2, but keep it configurable
    if (typeof parsed.minQty !== "number" || parsed.minQty < 1) {
      parsed.minQty = 2;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function cartLinesDiscountsGenerateRun(
  input: CartInput
): CartLinesDiscountsGenerateRunResult {
  const config = parseConfig(input);

  // No valid config → do nothing
  if (!config) {
    return EMPTY_RESULT;
  }

  const { products, minQty, percentOff } = config;

  const hasProductDiscountClass = input.discount.discountClasses.includes(
    "PRODUCT" as any
  );

  if (!hasProductDiscountClass) {
    return EMPTY_RESULT;
  }

  const qualifyingLines = input.cart.lines.filter((line) => {
    const qty = (line as any).quantity ?? 0;

    const productId =
      (line as any).merchandise?.product?.id ??
      (line as any).merchandise?.id ??
      null;

    if (!productId) return false;

    return qty >= minQty && products.includes(productId);
  });

  if (!qualifyingLines.length) {
    return EMPTY_RESULT;
  }

  const targets = qualifyingLines.map((line) => ({
    cartLine: { id: line.id },
  }));

  return {
    operations: [
      {
        productDiscountsAdd: {
          selectionStrategy: ProductDiscountSelectionStrategy.All,
          candidates: [
            {
              message: `Buy ${minQty}, get ${percentOff}% off`,
              targets,
              value: {
                percentage: {
                  value: percentOff,
                },
              },
            },
          ],
        },
      },
    ],
  };
}
