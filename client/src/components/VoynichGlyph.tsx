import React from "react";

interface VoynichGlyphProps {
  symbol?: string;
  color?: "phosphor" | "amber" | "static" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const VoynichGlyph: React.FC<VoynichGlyphProps> = ({ 
  symbol = "◊", 
  color = "phosphor", 
  size = "md",
  className = ""
}) => {
  const sizeClasses = {
    sm: "w-5 h-5",
    md: "w-6 h-6",
    lg: "w-8 h-8"
  };

  const colorClasses = {
    phosphor: "text-phosphor",
    amber: "text-amber",
    static: "text-static",
    danger: "text-danger"
  };

  return (
    <div 
      className={`voynich-glyph relative inline-flex items-center justify-center ${sizeClasses[size]} ${colorClasses[color]} ${className}`}
    >
      <div className="absolute inset-0 border border-current opacity-50 rounded-full"></div>
      <span className="relative z-10">{symbol}</span>
    </div>
  );
};

export default VoynichGlyph;
