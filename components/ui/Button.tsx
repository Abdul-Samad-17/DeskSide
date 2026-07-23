import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  children,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  const baseStyles =
    "inline-flex items-center justify-center font-medium rounded-xl transition-all focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shrink-0";

  const variants = {
    primary: "bg-[#B9895C] hover:bg-[#A9764F] text-[#1B2A3D] font-semibold shadow-sm",
    secondary: "bg-[#2B2B2E] hover:bg-[#3A4656] text-[#EDEAE2] border border-[#3A4656]",
    danger: "bg-red-600/80 hover:bg-red-600 text-white shadow-sm",
    ghost: "bg-transparent hover:bg-white/10 text-[#EDEAE2]",
  };

  const sizes = {
    sm: "min-h-[44px] px-3.5 text-xs sm:text-sm",
    md: "min-h-[44px] px-4 py-2 text-sm",
    lg: "min-h-[48px] px-5 py-2.5 text-base",
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
