import React from 'react';

const LogoGlyph: React.FC = () => {
  return (
    <svg viewBox="0 0 24 24" className="text-phosphor-500">
      <path 
        fill="currentColor" 
        d="M12,2 L2,7 L12,12 L22,7 L12,2 Z M12,22 L2,17 L2,7 M12,22 L22,17 L22,7 M12,22 L12,12" 
        stroke="currentColor" 
        strokeWidth="1" 
        fill="none"
      />
    </svg>
  );
};

export default LogoGlyph;
