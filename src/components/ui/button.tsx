import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

type ButtonVariant = "default" | "outline" | "ghost";
type ButtonSize = "default" | "sm" | "icon";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const variantClassMap: Record<ButtonVariant, string> = {
  default: "ui-btn ui-btn-default",
  outline: "ui-btn ui-btn-outline",
  ghost: "ui-btn ui-btn-ghost",
};

const sizeClassMap: Record<ButtonSize, string> = {
  default: "ui-btn-size-default",
  sm: "ui-btn-size-sm",
  icon: "ui-btn-size-icon",
};

export function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(variantClassMap[variant], sizeClassMap[size], className)}
      {...props}
    />
  );
}
