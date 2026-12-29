import React from "react";

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  variant?: "rect" | "circle" | "text";
  className?: string;
  style?: React.CSSProperties;
}

export const Skeleton: React.FC<SkeletonProps> = ({ 
  width = "100%", 
  height = "1rem", 
  variant = "rect", 
  className = "", 
  style 
}) => {
  const baseStyle: React.CSSProperties = {
    width,
    height,
    ...style
  };

  return (
    <div 
      className={`skeleton skeleton-${variant} ${className}`} 
      style={baseStyle}
    />
  );
};
