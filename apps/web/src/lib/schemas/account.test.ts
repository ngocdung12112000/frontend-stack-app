import { describe, expect, it } from "vitest";
import { addressSchema, deleteAccountSchema, profileSchema } from "./account";

const address = {
  recipientName: "Ada Lovelace",
  phone: "+84901234567",
  line1: "1 Main St",
  line2: "",
  ward: "",
  district: "",
  city: "Hanoi",
  countryCode: "VN",
  postalCode: "",
};

describe("profileSchema", () => {
  it("F02_US1_AcceptsEmptyPhoneToClearIt", () => {
    expect(profileSchema.safeParse({ fullName: "Ada", phone: "" }).success).toBe(true);
  });
  it("F02_BR3_RejectsPhoneWithoutPlus", () => {
    const r = profileSchema.safeParse({ fullName: "Ada", phone: "0901234567" });
    expect(r.success).toBe(false);
  });
  it("F02_US1_RequiresName", () => {
    expect(profileSchema.safeParse({ fullName: "  ", phone: "" }).success).toBe(false);
  });
});

describe("addressSchema", () => {
  it("F02_US2_AcceptsValidAddress", () => {
    expect(addressSchema.safeParse(address).success).toBe(true);
  });
  it("F02_BR4_RequiredFields", () => {
    const r = addressSchema.safeParse({ ...address, recipientName: "", line1: "", city: "" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const keys = r.error.issues.map((i) => i.path[0]);
      expect(keys).toEqual(expect.arrayContaining(["recipientName", "line1", "city"]));
    }
  });
  it("F02_BR4_LengthLimits", () => {
    expect(addressSchema.safeParse({ ...address, line1: "x".repeat(201) }).success).toBe(false);
    expect(addressSchema.safeParse({ ...address, postalCode: "x".repeat(21) }).success).toBe(false);
  });
  it("F02_BR3_PhoneMustBeE164", () => {
    expect(addressSchema.safeParse({ ...address, phone: "123" }).success).toBe(false);
  });
  it("F02_BR4_CountryIsTwoLetters", () => {
    expect(addressSchema.safeParse({ ...address, countryCode: "VNM" }).success).toBe(false);
    expect(addressSchema.safeParse({ ...address, countryCode: "" }).success).toBe(false);
  });
});

describe("deleteAccountSchema", () => {
  it("F02_US4_RequiresPassword", () => {
    expect(deleteAccountSchema.safeParse({ password: "" }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ password: "x" }).success).toBe(true);
  });
});
