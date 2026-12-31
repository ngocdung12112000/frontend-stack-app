import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { laptopDetail } from "@/mocks/catalog-fixtures";
import { server } from "@/mocks/server";
import { ProductPurchase } from "./product-purchase";

const props = {
  options: (laptopDetail.options ?? []).map((o) => ({ name: o.name, values: o.values })),
  variants: (laptopDetail.variants ?? []).map((v) => ({ ...v })),
  currency: "USD",
};

const availability = (body: unknown, status = 200) =>
  server.use(
    http.get("*/api/inventory/availability", () => HttpResponse.json(body as never, { status })),
  );

describe("F05 stock badge on the product page", () => {
  it("follows the selected variant", async () => {
    availability([
      { sku: "AUR-SIL-256", status: "InStock", available: null },
      { sku: "AUR-SIL-512", status: "Low", available: 3 },
    ]);
    const user = userEvent.setup();
    render(<ProductPurchase {...props} />);
    expect(await screen.findByText("In stock")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "512GB" }));
    expect(screen.getByText("Only 3 left")).toBeInTheDocument();
  });

  it("says out of stock", async () => {
    availability([{ sku: "AUR-SIL-256", status: "Out", available: 0 }]);
    render(<ProductPurchase {...props} />);
    expect(await screen.findByText("Out of stock")).toBeInTheDocument();
  });

  it("shows nothing when inventory cannot answer", async () => {
    let asked = false;
    server.use(
      http.get("*/api/inventory/availability", () => {
        asked = true;
        return HttpResponse.json({ code: "INVENTORY_UNAVAILABLE" }, { status: 503 });
      }),
    );
    render(<ProductPurchase {...props} />);
    await waitFor(() => expect(asked).toBe(true));
    expect(screen.queryByTestId("stock-status")).not.toBeInTheDocument();
    expect(screen.getByText("$999.00")).toBeInTheDocument();
  });
});
