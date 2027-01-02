"use client";

import { useState, type ComponentPropsWithRef } from "react";
import { Eye, EyeOff } from "lucide-react";

type PasswordFieldProps = Omit<ComponentPropsWithRef<"input">, "type"> & {
  visibilityLabel?: string;
};

export function PasswordField({
  visibilityLabel = "password",
  className = "",
  disabled,
  ...inputProps
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const toggleLabel = `${visible ? "Hide" : "Show"} ${visibilityLabel}`;

  return (
    <div className="relative">
      <input
        // A revealed password must not reach a browser's online spell checker.
        spellCheck={false}
        {...inputProps}
        type={visible ? "text" : "password"}
        disabled={disabled}
        className={`${className} pr-12`}
      />
      <button
        type="button"
        aria-label={toggleLabel}
        aria-controls={inputProps.id}
        title={toggleLabel}
        disabled={disabled}
        onClick={() => setVisible(!visible)}
        className="absolute inset-y-0 right-0 flex min-w-[44px] items-center justify-center rounded-r-xl text-[#B7B2A6] hover:text-[#EDEAE2] focus-visible:outline-2 focus-visible:outline-[#F2B84B] disabled:opacity-50"
      >
        {visible ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
      </button>
    </div>
  );
}
