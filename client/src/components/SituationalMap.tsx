import { useState } from "react";
import { motion } from "framer-motion";
import VoynichGlyph from "./VoynichGlyph";
import { Plus, Minus, Maximize2 } from "lucide-react";

// Map view options
const VIEW_OPTIONS = ["OPERATIONAL", "DEPLOYMENT", "CUSTOMER ACTIVITY"];

const SituationalMap = () => {
  const [currentView, setCurrentView] = useState<string>(VIEW_OPTIONS[0]);
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  const handleZoomIn = () => {
    if (zoomLevel < 2) setZoomLevel(zoomLevel + 0.25);
  };

  const handleZoomOut = () => {
    if (zoomLevel > 0.5) setZoomLevel(zoomLevel - 0.25);
  };

  const handleResetZoom = () => {
    setZoomLevel(1);
  };

  const handleViewChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCurrentView(e.target.value);
  };

  return (
    <motion.div 
      className="col-span-12 lg:col-span-6 bg-obsidian-light rounded-sm border border-obsidian-light overflow-hidden flex flex-col"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
    >
      <div className="p-3 border-b border-obsidian flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <VoynichGlyph symbol="⊞" color="amber" />
          <h2 className="text-amber font-alien text-sm">SITUATIONAL MAP</h2>
        </div>
        <div className="flex items-center space-x-2">
          <div className="text-xs font-mono text-static-dark">VIEW: <span className="text-amber">{currentView}</span></div>
          <select 
            className="ml-2 bg-obsidian text-amber border border-obsidian-light text-xs font-mono p-1 focus:outline-none focus:border-amber"
            value={currentView}
            onChange={handleViewChange}
          >
            {VIEW_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
      </div>
      
      <div className="flex-grow relative p-4" style={{ minHeight: "300px" }}>
        <div className="absolute inset-0 overflow-hidden">
          {/* Stylized map background */}
          <div 
            className="absolute inset-0 opacity-20 bg-obsidian" 
            style={{ 
              backgroundImage: "radial-gradient(circle, rgba(0,255,156,0.1) 1px, transparent 1px)", 
              backgroundSize: `${20 * zoomLevel}px ${20 * zoomLevel}px`,
              transformOrigin: "center",
              transition: "all 0.3s ease"
            }}
          ></div>
          
          {/* Map visualization - grid layout of a factory floor plan */}
          <div className="absolute inset-6" style={{ transform: `scale(${zoomLevel})`, transformOrigin: "center", transition: "all 0.3s ease" }}>
            {/* Section borders */}
            <div className="absolute left-0 top-0 bottom-0 border-l border-static-dark opacity-30"></div>
            <div className="absolute right-0 top-0 bottom-0 border-r border-static-dark opacity-30"></div>
            <div className="absolute top-0 left-0 right-0 border-t border-static-dark opacity-30"></div>
            <div className="absolute bottom-0 left-0 right-0 border-b border-static-dark opacity-30"></div>
            <div className="absolute top-1/2 left-0 right-0 border-t border-static-dark opacity-30"></div>
            <div className="absolute left-1/2 top-0 bottom-0 border-l border-static-dark opacity-30"></div>
            
            {/* Section labels */}
            <div className="absolute top-1 left-1 text-static-dark text-xs font-mono">SECTOR A</div>
            <div className="absolute top-1 right-1 text-static-dark text-xs font-mono text-right">SECTOR B</div>
            <div className="absolute bottom-1 left-1 text-static-dark text-xs font-mono">SECTOR C</div>
            <div className="absolute bottom-1 right-1 text-static-dark text-xs font-mono text-right">SECTOR D</div>
            
            {/* Active nodes (production units) */}
            <div className="absolute top-[20%] left-[30%] w-3 h-3 bg-phosphor rounded-full animate-glow">
              <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-phosphor text-xs font-mono">A-1</div>
            </div>
            
            <div className="absolute top-[25%] left-[70%] w-3 h-3 bg-phosphor rounded-full animate-glow">
              <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-phosphor text-xs font-mono">B-2</div>
            </div>
            
            {/* Anomaly indicator */}
            <div className="absolute top-[70%] left-[20%] w-3 h-3 bg-danger rounded-full animate-pulse">
              <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-danger text-xs font-mono">C-7</div>
            </div>
            
            {/* Operator positions */}
            <div className="absolute top-[15%] left-[35%] w-4 h-4 border border-amber rounded-full flex items-center justify-center animate-glow">
              <span className="text-amber text-[8px] font-mono">O1</span>
            </div>
            
            <div className="absolute top-[20%] left-[75%] w-4 h-4 border border-amber rounded-full flex items-center justify-center animate-glow">
              <span className="text-amber text-[8px] font-mono">O2</span>
            </div>
            
            <div className="absolute top-[65%] left-[22%] w-4 h-4 border border-amber rounded-full flex items-center justify-center animate-glow">
              <span className="text-amber text-[8px] font-mono">O3</span>
            </div>
          </div>
          
          {/* Scan line effect */}
          <div className="scan-line"></div>
        </div>
        
        {/* Map controls */}
        <div className="absolute bottom-4 right-4 flex space-x-2">
          <button 
            onClick={handleZoomIn}
            className="w-6 h-6 bg-obsidian border border-static-dark flex items-center justify-center text-static-dark hover:text-static transition"
          >
            <Plus className="h-3 w-3" />
          </button>
          <button 
            onClick={handleZoomOut}
            className="w-6 h-6 bg-obsidian border border-static-dark flex items-center justify-center text-static-dark hover:text-static transition"
          >
            <Minus className="h-3 w-3" />
          </button>
          <button 
            onClick={handleResetZoom}
            className="w-6 h-6 bg-obsidian border border-static-dark flex items-center justify-center text-static-dark hover:text-static transition"
          >
            <Maximize2 className="h-3 w-3" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default SituationalMap;
