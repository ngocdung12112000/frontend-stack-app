import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  setDefault: vi.fn(),
  profile: vi.fn(),
  deleteAccount: vi.fn(),
}));

vi.mock("@/app/account/addresses/actions", () => ({
  createAddressAction: actions.create,
  updateAddressAction: actions.update,
  deleteAddressAction: actions.remove,
  setDefaultAddressAction: actions.setDefault,
}));
vi.mock("@/app/account/actions", () => ({ updateProfileAction: actions.profile }));
vi.mock("@/app/account/security/actions", () => ({
  deleteAccountAction: actions.deleteAccount,
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/account/addresses",
  useSearchParams: () => new URLSearchParams("notice=account-deleted"),
}));

import { AccountDeletedNotice } from "./account-deleted-notice";
import { AddressBook, type AddressView } from "./address-book";
import { DeleteAccountSection } from "./delete-account";
import { ProfileCard } from "./profile-card";

const make = (n: number, isDefault = false): AddressView => ({
  id: `0197a2b0-0000-7000-8000-${String(n).padStart(12, "0")}`,
  recipientName: `Person ${n}`,
  phone: "+84901234567",
  line1: `${n} Main St`,
  line2: "",
  ward: "",
  district: "",
  city: "Hanoi",
  countryCode: "VN",
  postalCode: "",
  isDefault,
});

beforeEach(() => Object.values(actions).forEach((fn) => fn.mockReset()));

describe("AddressBook", () => {
  it("F02_US2_EmptyState_OffersFirstAddress", () => {
    render(<AddressBook addresses={[]} />);
    expect(screen.getByText("No saved addresses yet")).toBeInTheDocument();
  });

  it("F02_AC2_SettingDefault_MovesBadgeAndCallsAction", async () => {
    let finish!: (v: { ok: true }) => void;
    actions.setDefault.mockReturnValue(new Promise((r) => (finish = r)));
    const user = userEvent.setup();
    render(<AddressBook addresses={[make(1, true), make(2)]} />);
    const items = () => screen.getAllByRole("listitem");
    expect(within(items()[0]!).getByText("Default")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Set address for Person 2 as default" }));

    await waitFor(() => expect(actions.setDefault).toHaveBeenCalledWith(make(2).id));
    // Optimistic state: Person 2 is first and carries the single badge.
    await waitFor(() => expect(within(items()[0]!).getByText("Person 2")).toBeInTheDocument());
    expect(screen.getAllByText("Default")).toHaveLength(1);
    finish({ ok: true });
  });

  it("F02_US2_ServerFieldError_ShownUnderPhoneInput", async () => {
    actions.create.mockResolvedValue({
      ok: false,
      code: "IDENTITY_VALIDATION_FAILED",
      formError: "Please check the highlighted fields and try again.",
      fieldErrors: { phone: ["The phone number is not valid."] },
    });
    const user = userEvent.setup();
    render(<AddressBook addresses={[]} />);
    await user.click(screen.getAllByRole("button", { name: /add (your first )?address/i })[0]!);
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Recipient name"), "Ada");
    await user.type(within(dialog).getByLabelText("Phone"), "+84901234567");
    await user.type(within(dialog).getByLabelText("Address line 1"), "1 Main St");
    await user.type(within(dialog).getByLabelText("City"), "Hanoi");
    await user.click(within(dialog).getByRole("button", { name: "Add address" }));
    expect(await within(dialog).findByText("The phone number is not valid.")).toBeInTheDocument();
  });

  it("F02_AC3_AtTenAddresses_DisablesAddAndShowsLimitMessage", () => {
    const ten = Array.from({ length: 10 }, (_, i) => make(i + 1, i === 0));
    render(<AddressBook addresses={ten} />);
    expect(screen.getByRole("button", { name: /add address/i })).toBeDisabled();
    expect(screen.getByText(/reached the limit of 10 saved addresses/i)).toBeInTheDocument();
  });

  it("F02_AC3_Server409_ShowsLimitMessageInDialog", async () => {
    actions.create.mockResolvedValue({
      ok: false,
      code: "IDENTITY_ADDRESS_LIMIT_REACHED",
      formError: "You have reached the limit of 10 saved addresses. Delete one to add another.",
    });
    const user = userEvent.setup();
    render(<AddressBook addresses={[]} />);
    await user.click(screen.getAllByRole("button", { name: /add (your first )?address/i })[0]!);
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Recipient name"), "Ada");
    await user.type(within(dialog).getByLabelText("Phone"), "+84901234567");
    await user.type(within(dialog).getByLabelText("Address line 1"), "1 Main St");
    await user.type(within(dialog).getByLabelText("City"), "Hanoi");
    await user.click(within(dialog).getByRole("button", { name: "Add address" }));
    expect(await within(dialog).findByText(/limit of 10/i)).toBeInTheDocument();
  });

  it("F02_US2_Delete_AsksForConfirmation_ThenCallsAction", async () => {
    actions.remove.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<AddressBook addresses={[make(1, true), make(2)]} />);
    await user.click(screen.getByRole("button", { name: "Delete address for Person 2" }));
    const dialog = await screen.findByRole("dialog");
    expect(actions.remove).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: "Delete address" }));
    await waitFor(() => expect(actions.remove).toHaveBeenCalledWith(make(2).id));
  });
});

describe("ProfileCard", () => {
  const profile = {
    fullName: "Ada",
    email: "ada@example.com",
    phone: "",
    roles: "Customer",
    emailConfirmed: true,
    memberSince: "1 Nov 2026",
  };

  it("F02_US1_EditSubmitsNameAndPhone", async () => {
    actions.profile.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<ProfileCard profile={profile} />);
    await user.click(screen.getByRole("button", { name: /edit profile/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Phone"), "+84901234567");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(actions.profile).toHaveBeenCalledWith({ fullName: "Ada", phone: "+84901234567" }),
    );
  });

  it("F02_BR3_InvalidPhone_BlockedClientSide", async () => {
    const user = userEvent.setup();
    render(<ProfileCard profile={profile} />);
    await user.click(screen.getByRole("button", { name: /edit profile/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Phone"), "0901234567");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));
    expect(
      await within(dialog).findByText(
        "Use international format with a country code, e.g. +84901234567",
      ),
    ).toBeInTheDocument();
    expect(actions.profile).not.toHaveBeenCalled();
  });
});

describe("DeleteAccountSection", () => {
  it("F02_US4_WrongPassword_ShowsMessage", async () => {
    actions.deleteAccount.mockResolvedValue({
      ok: false,
      code: "IDENTITY_INVALID_CURRENT_PASSWORD",
      formError: "That password is incorrect.",
    });
    const user = userEvent.setup();
    render(<DeleteAccountSection />);
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Password"), "nope");
    await user.click(within(dialog).getByRole("button", { name: /permanently delete/i }));
    expect(await within(dialog).findByText("That password is incorrect.")).toBeInTheDocument();
    expect(actions.deleteAccount).toHaveBeenCalledWith({ password: "nope" });
  });

  it("F02_US4_RequiresPasswordBeforeCallingAction", async () => {
    const user = userEvent.setup();
    render(<DeleteAccountSection />);
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /permanently delete/i }));
    expect(await within(dialog).findByText("Enter your password to confirm")).toBeInTheDocument();
    expect(actions.deleteAccount).not.toHaveBeenCalled();
  });
});

describe("AccountDeletedNotice", () => {
  it("F02_AC5_ShowsNoticeAfterDeletion", () => {
    render(<AccountDeletedNotice />);
    expect(screen.getByRole("status")).toHaveTextContent(/account has been deleted/i);
  });
});
