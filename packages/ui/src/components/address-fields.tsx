"use client";

import type { Control } from "react-hook-form";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "./form";
import { Input } from "./input";
import { NativeSelect } from "./native-select";

export type AddressFormValues = {
  recipientName: string;
  phone: string;
  line1: string;
  line2: string;
  ward: string;
  district: string;
  city: string;
  countryCode: string;
  postalCode: string;
};

export const DEFAULT_COUNTRIES = ["VN", "US", "GB", "SG", "AU", "CA", "DE", "FR", "JP", "KR", "TH"];

function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(undefined, { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/**
 * Presentational address inputs for react-hook-form (F02 AddressForm, reused by the checkout
 * address step). The caller owns the form, the zod resolver and submission, so server field
 * errors set with `form.setError` appear under the matching input.
 */
export function AddressFields({
  control,
  countries = DEFAULT_COUNTRIES,
}: {
  control: Control<AddressFormValues>;
  countries?: string[];
}) {
  const text = (
    name: keyof AddressFormValues,
    label: string,
    props: { autoComplete?: string; type?: string; placeholder?: string; optional?: boolean } = {},
  ) => (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>
            {label}
            {props.optional && (
              <span className="font-normal text-muted-foreground"> (optional)</span>
            )}
          </FormLabel>
          <FormControl>
            <Input
              type={props.type}
              autoComplete={props.autoComplete}
              placeholder={props.placeholder}
              {...field}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-1">
        {text("recipientName", "Recipient name", { autoComplete: "name" })}
      </div>
      <div className="sm:col-span-1">
        {text("phone", "Phone", {
          autoComplete: "tel",
          type: "tel",
          placeholder: "+84901234567",
        })}
      </div>
      <div className="sm:col-span-2">
        {text("line1", "Address line 1", { autoComplete: "address-line1" })}
      </div>
      <div className="sm:col-span-2">
        {text("line2", "Address line 2", { autoComplete: "address-line2", optional: true })}
      </div>
      {text("ward", "Ward", { optional: true })}
      {text("district", "District", { optional: true })}
      {text("city", "City", { autoComplete: "address-level2" })}
      {text("postalCode", "Postal code", { autoComplete: "postal-code", optional: true })}
      <FormField
        control={control}
        name="countryCode"
        render={({ field }) => {
          // Keep an existing address's country selectable even if it is not in the short list.
          const codes =
            field.value && !countries.includes(field.value.toUpperCase())
              ? [field.value.toUpperCase(), ...countries]
              : countries;
          return (
            <FormItem className="sm:col-span-2">
              <FormLabel>Country</FormLabel>
              <FormControl>
                <NativeSelect autoComplete="country" {...field}>
                  <option value="">Select a country</option>
                  {codes.map((c) => (
                    <option key={c} value={c}>
                      {countryName(c)}
                    </option>
                  ))}
                </NativeSelect>
              </FormControl>
              <FormMessage />
            </FormItem>
          );
        }}
      />
    </div>
  );
}
