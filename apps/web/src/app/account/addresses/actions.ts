"use server";

import { revalidatePath } from "next/cache";
import { fromProblem, networkFailure, type ActionResult } from "@stackshop/auth";
import { createAuthedApi, getAccessToken, validationFailure } from "@stackshop/auth/server";
import {
  addressIdSchema,
  addressSchema,
  blankToNull,
  type AddressInput,
} from "@/lib/schemas/account";

const expired = () => fromProblem(undefined, { status: 401, headers: new Headers() });

function toBody(v: AddressInput) {
  return {
    recipientName: v.recipientName,
    phone: v.phone,
    line1: v.line1,
    line2: blankToNull(v.line2),
    ward: blankToNull(v.ward),
    district: blankToNull(v.district),
    city: v.city,
    countryCode: v.countryCode.toUpperCase(),
    postalCode: blankToNull(v.postalCode),
  };
}

const done = () => revalidatePath("/account/addresses");

/** US-02.2: create. 409 IDENTITY_ADDRESS_LIMIT_REACHED at 10 addresses (BR-01). */
export async function createAddressAction(input: AddressInput): Promise<ActionResult> {
  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  if (!(await getAccessToken())) return expired();
  try {
    const { error, response } = await createAuthedApi().POST("/api/v1/addresses", {
      body: toBody(parsed.data),
    });
    if (!response.ok) return fromProblem(error, response);
  } catch {
    return networkFailure();
  }
  done();
  return { ok: true };
}

export async function updateAddressAction(id: string, input: AddressInput): Promise<ActionResult> {
  const parsedId = addressIdSchema.safeParse({ id });
  if (!parsedId.success) return validationFailure(parsedId.error);
  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  if (!(await getAccessToken())) return expired();
  try {
    const { error, response } = await createAuthedApi().PUT("/api/v1/addresses/{id}", {
      params: { path: { id: parsedId.data.id } },
      body: toBody(parsed.data),
    });
    if (!response.ok) return fromProblem(error, response);
  } catch {
    return networkFailure();
  }
  done();
  return { ok: true };
}

export async function deleteAddressAction(id: string): Promise<ActionResult> {
  const parsedId = addressIdSchema.safeParse({ id });
  if (!parsedId.success) return validationFailure(parsedId.error);
  if (!(await getAccessToken())) return expired();
  try {
    const { error, response } = await createAuthedApi().DELETE("/api/v1/addresses/{id}", {
      params: { path: { id: parsedId.data.id } },
    });
    if (!response.ok) return fromProblem(error, response);
  } catch {
    return networkFailure();
  }
  done();
  return { ok: true };
}

/** US-02.3: the previous default is unset by the API in the same transaction (AC-2). */
export async function setDefaultAddressAction(id: string): Promise<ActionResult> {
  const parsedId = addressIdSchema.safeParse({ id });
  if (!parsedId.success) return validationFailure(parsedId.error);
  if (!(await getAccessToken())) return expired();
  try {
    const { error, response } = await createAuthedApi().POST("/api/v1/addresses/{id}/default", {
      params: { path: { id: parsedId.data.id } },
    });
    if (!response.ok) return fromProblem(error, response);
  } catch {
    return networkFailure();
  }
  done();
  return { ok: true };
}
