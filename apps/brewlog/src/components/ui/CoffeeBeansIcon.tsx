import { clsx } from "clsx";
import styles from "./coffee-beans-icon.module.css";
import React, { useId } from "react";

interface CoffeeBeansIconProps extends Omit<React.SVGProps<SVGSVGElement>, "width" | "height"> {
  size?: "sm" | "md" | "lg";
  filled?: boolean;
}

export const CoffeeBeansIcon: React.FC<CoffeeBeansIconProps> = ({
  size = "md",
  filled = false,
  className = "",
  ...props
}) => {
  const maskId = useId();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={clsx(
        styles.root,
        { sm: styles.small, md: styles.medium, lg: styles.large }[size],
        className,
      )}
      {...props}
    >
      {filled && (
        <defs>
          <mask id={maskId}>
            <rect width="24" height="24" fill="white" />
            <g transform="rotate(-30 12 12)">
              <path
                d="M 12 4.5 C 9.5 8.5, 14.5 15.5, 12 19.5"
                fill="none"
                stroke="black"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>
          </mask>
        </defs>
      )}
      {/* A single, beautifully stylized coffee bean, tilted organically */}
      <g transform="rotate(-30 12 12)">
        {/* Elongated organic coffee bean outline */}
        <path
          d="M 12 3 C 8.1 3, 5 7, 5 12 C 5 17, 8.1 21, 12 21 C 15.9 21, 19 17, 19 12 C 19 7, 15.9 3, 12 3 Z"
          fill={filled ? "currentColor" : "none"}
          strokeWidth={filled ? "1.5" : "2"}
          mask={filled ? `url(#${maskId})` : undefined}
        />
        {/* Characteristic organic S-curve crease */}
        {!filled && <path d="M 12 5 C 9.5 9, 14.5 15, 12 19" />}
      </g>
    </svg>
  );
};

export default CoffeeBeansIcon;
