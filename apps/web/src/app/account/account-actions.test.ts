// @vitest-environment node
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeJwt } from "@stackshop/auth/testing";
import { problem } from "@/mocks/handlers";
import { server } from "@/mocks/server";

const jar = vi.hoisted(() => ({ store: new Map<string, string>(), set: vi.fn() }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    set: jar.set,
    get: (name: string) => (jar.store.has(name) ? { value: jar.store.get(name) } : undefined),
  }),
  headers: async () => new Headers({ host: "localhost:3000" }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));
const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));

import { updateProfileAction } from "./actions";
import {
  createAddressAction,
  deleteAddressAction,
  setDefaultAddressAction,
  updateAddressAction,
} from "./addresses/actions";
import { deleteAccountAction } from "./security/actions";

const base = process.env.API_BASE_URL || "http://localhost:5000";
const api = (path: string) => `${base}/api/v1${path}`;
const id = "0197a2b0-0000-7000-8000-0000000000b1";
const address = {
  recipientName: "Ada",
  phone: "+84901234567",
  line1: "1 Main St",
  line2: "",
  ward: "",
  district: "",
  city: "Hanoi",
  countryCode: "vn",
  postalCode: "",
};

beforeEach(() => {
  jar.store.clear();
  jar.store.set("at", makeJwt({ expiresInSeconds: 900 }));
  jar.set.mockClear();
  revalidatePath.mockClear();
});

describe("addresses actions", () => {
  it("F02_AC1_CreateSendsBlankOptionalsAsNull_UppercasesCountry_AndRevalidates", async () => {
    let body: unknown;
    server.use(
      http.post(api("/addresses"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ id }, { status: 201 });
      }),
    );
    expect(await createAddressAction(address)).toEqual({ ok: true });
    expect(body).toMatchObject({ line2: null, ward: null, postalCode: null, countryCode: "VN" });
    expect(revalidatePath).toHaveBeenCalledWith("/account/addresses");
  });

  it("F02_US2_ServerFieldErrors_AreMappedToFormFields", async () => {
    server.use(
      http.post(api("/addresses"), () =>
        problem(400, "IDENTITY_VALIDATION_FAILED", {
          errors: { phone: ["The phone number is not valid."], line1: ["Too long"] },
        }),
      ),
    );
    const result = await createAddressAction(address);
    expect(result.ok).toBe(false);
    expect(result.fieldErrors).toEqual({
      phone: ["The phone number is not valid."],
      line1: ["Too long"],
    });
  });

  it("F02_AC3_EleventhAddress_409_ShowsLimitMessage", async () => {
    server.use(http.post(api("/addresses"), () => problem(409, "IDENTITY_ADDRESS_LIMIT_REACHED")));
    const result = await createAddressAction(address);
    expect(result.code).toBe("IDENTITY_ADDRESS_LIMIT_REACHED");
    expect(result.formError).toMatch(/limit of 10/i);
  });

  it("F02_AC4_OtherUsersAddress_404_ShowsNotFoundMessage", async () => {
    server.use(http.put(api("/addresses/:id"), () => problem(404, "IDENTITY_ADDRESS_NOT_FOUND")));
    const result = await updateAddressAction(id, address);
    expect(result.code).toBe("IDENTITY_ADDRESS_NOT_FOUND");
    expect(result.formError).toMatch(/no longer exists/i);
  });

  it("F02_Create_InvalidInput_NeverCallsApi", async () => {
    server.use(
      http.post(api("/addresses"), () => {
        throw new Error("must not be called");
      }),
    );
    const result = await createAddressAction({ ...address, phone: "0901234567", city: "" });
    expect(result.fieldErrors).toHaveProperty("phone");
    expect(result.fieldErrors).toHaveProperty("city");
  });

  it("F02_AC2_SetDefault_PostsAndRevalidates", async () => {
    let hit = "";
    server.use(
      http.post(api("/addresses/:id/default"), ({ params }) => {
        hit = String(params.id);
        return HttpResponse.json({ id });
      }),
    );
    expect(await setDefaultAddressAction(id)).toEqual({ ok: true });
    expect(hit).toBe(id);
    expect(revalidatePath).toHaveBeenCalledWith("/account/addresses");
  });

  it("F02_US2_Delete_204_Ok", async () => {
    expect(await deleteAddressAction(id)).toEqual({ ok: true });
  });

  it("F02_Addresses_WithoutAccessToken_IsSessionExpired", async () => {
    jar.store.clear();
    const result = await deleteAddressAction(id);
    expect(result.code).toBe("SESSION_EXPIRED");
  });

  it("F02_Addresses_Api401_IsSessionExpired", async () => {
    server.use(http.delete(api("/addresses/:id"), () => new HttpResponse(null, { status: 401 })));
    expect((await deleteAddressAction(id)).code).toBe("SESSION_EXPIRED");
  });
});

describe("updateProfileAction", () => {
  it("F02_US1_SendsNameAndPhone_AndRevalidates", async () => {
    let body: unknown;
    server.use(
      http.patch(api("/users/me"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({});
      }),
    );
    expect(await updateProfileAction({ fullName: "Ada", phone: "" })).toEqual({ ok: true });
    expect(body).toEqual({ fullName: "Ada", phone: "" });
    expect(revalidatePath).toHaveBeenCalledWith("/account");
  });

  it("F02_US1_ServerFieldError_ForPhone", async () => {
    server.use(
      http.patch(api("/users/me"), () =>
        problem(400, "IDENTITY_VALIDATION_FAILED", { errors: { phone: ["Invalid phone"] } }),
      ),
    );
    const result = await updateProfileAction({ fullName: "Ada", phone: "+84901234567" });
    expect(result.fieldErrors).toEqual({ phone: ["Invalid phone"] });
  });
});

describe("deleteAccountAction", () => {
  it("F02_AC5_Success_ClearsCookiesAndRedirectsHomeWithNotice", async () => {
    await expect(deleteAccountAction({ password: "Passw0rd!" })).rejects.toThrow(
      "NEXT_REDIRECT:/?notice=account-deleted",
    );
    const cleared = jar.set.mock.calls.map((c) => [c[0], c[2]?.maxAge]);
    expect(cleared).toEqual(
      expect.arrayContaining([
        ["at", 0],
        ["rt", 0],
      ]),
    );
  });

  it("F02_US4_WrongPassword_400_ShowsMessage_KeepsSession", async () => {
    server.use(
      http.delete(api("/users/me"), () => problem(400, "IDENTITY_INVALID_CURRENT_PASSWORD")),
    );
    const result = await deleteAccountAction({ password: "wrong" });
    expect(result.ok).toBe(false);
    expect(result.formError).toBe("That password is incorrect.");
    expect(jar.set).not.toHaveBeenCalled();
  });

  it("F02_US4_EmptyPassword_RejectedBeforeApi", async () => {
    const result = await deleteAccountAction({ password: "" });
    expect(result.fieldErrors).toHaveProperty("password");
  });
});
