import type { ComponentProps, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { cn } from "../lib/cn";
import styles from "./fab.module.css";

type FloatingActionButtonBaseProps = {
  icon?: ReactNode;
  label?: string;
  offsetForNav?: boolean;
  className?: string;
  children?: ReactNode;
};

export type FloatingActionButtonLinkProps = FloatingActionButtonBaseProps &
  Omit<LinkProps, "className" | "children"> & {
    to: string;
  };

export type FloatingActionButtonButtonProps = FloatingActionButtonBaseProps &
  Omit<ComponentProps<"button">, "className" | "children"> & {
    to?: undefined;
  };

export type FloatingActionButtonProps =
  | FloatingActionButtonLinkProps
  | FloatingActionButtonButtonProps;

export function FloatingActionButton(props: FloatingActionButtonProps) {
  const { icon, label, offsetForNav = true, className, children } = props;
  const classes = cn(
    styles.root,
    Boolean(label) && styles.extended,
    !offsetForNav && styles.noNavOffset,
    className,
  );
  const content = (
    <>
      {icon}
      {label ? <span className={styles.label}>{label}</span> : null}
      {children}
    </>
  );

  if (typeof props.to === "string") {
    const {
      icon: _icon,
      label: _label,
      offsetForNav: _offsetForNav,
      className: _className,
      children: _children,
      to,
      viewTransition = true,
      ...linkProps
    } = props;
    return (
      <Link to={to} viewTransition={viewTransition} className={classes} {...linkProps}>
        {content}
      </Link>
    );
  }

  const {
    icon: _icon,
    label: _label,
    offsetForNav: _offsetForNav,
    className: _className,
    children: _children,
    to: _to,
    type = "button",
    ...buttonProps
  } = props;

  return (
    <button type={type} className={classes} {...buttonProps}>
      {content}
    </button>
  );
}
