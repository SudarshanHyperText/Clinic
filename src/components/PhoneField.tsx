"use client";

import { useState } from "react";

export function PhoneField({
  name = "phone",
  defaultValue = "",
  required = true,
}: {
  name?: string;
  defaultValue?: string;
  required?: boolean;
}) {
  const [value, setValue] = useState(defaultValue.replace(/\D/g, "").slice(0, 10));
  const bad = value.length > 0 && value.length !== 10;

  return (
    <input
      name={name}
      inputMode="numeric"
      autoComplete="tel"
      maxLength={10}
      required={required}
      pattern="[0-9]{10}"
      title="Enter 10 digits"
      value={value}
      aria-invalid={bad}
      className={bad ? "phone-bad" : undefined}
      onChange={(event) => setValue(event.target.value.replace(/\D/g, "").slice(0, 10))}
    />
  );
}
