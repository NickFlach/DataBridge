import { motion } from "framer-motion";
import { X, Shield, AlertTriangle } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import VoynichGlyph from "./VoynichGlyph";

interface ClassifiedModeProps {
  onClose: () => void;
}

const ClassifiedMode = ({ onClose }: ClassifiedModeProps) => {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  
  const handleNavigate = (path: string) => {
    setLocation(path);
    onClose();
  };
  
  return (
    <motion.div 
      className="fixed inset-0 z-40 bg-obsidian-dark bg-opacity-95 backdrop-filter backdrop-blur-sm overflow-y-auto"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="p-4">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <VoynichGlyph symbol="⊕" color="amber" size="lg" />
            <h2 className="text-amber font-alien text-lg">CLASSIFIED MODE</h2>
            <div className="animate-pulse text-xs font-mono text-danger">RESTRICTED ACCESS</div>
          </div>
          <button 
            onClick={onClose} 
            className="text-static-dark hover:text-static transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        
        {/* Quick Access Navigation */}
        <div className="mb-6 bg-obsidian rounded-sm border border-amber p-4">
          <h3 className="text-amber font-alien text-sm mb-3">CLASSIFIED ACCESS</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {user?.role === 'Administrator' && (
              <button
                onClick={() => handleNavigate('/security')}
                className="flex items-center space-x-2 p-3 bg-obsidian-light rounded-sm border border-danger transition-all hover:bg-danger hover:bg-opacity-10"
              >
                <Shield className="text-danger h-5 w-5" />
                <div>
                  <div className="text-danger text-xs font-mono">SECURITY MONITORING</div>
                  <div className="text-static-dark text-xs">Threat detection and response</div>
                </div>
              </button>
            )}
            
            <button
              onClick={() => handleNavigate('/engagement')}
              className="flex items-center space-x-2 p-3 bg-obsidian-light rounded-sm border border-phosphor transition-all hover:bg-phosphor hover:bg-opacity-10"
            >
              <AlertTriangle className="text-phosphor h-5 w-5" />
              <div>
                <div className="text-phosphor text-xs font-mono">ENGAGEMENT VERIFICATION</div>
                <div className="text-static-dark text-xs">ZK protocol access</div>
              </div>
            </button>
          </div>
        </div>
        
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 lg:col-span-6 bg-obsidian-light rounded-sm border border-amber p-4">
            <h3 className="text-amber font-alien text-sm mb-4">SENSITIVE METRICS</h3>
            
            <div className="space-y-4">
              <div>
                <div className="text-xs font-mono text-static mb-1">PRODUCTION EFFICIENCY</div>
                <div className="text-2xl font-alien text-amber mb-2">87.3%</div>
                <div className="h-1 w-full bg-obsidian">
                  <div className="h-full bg-amber" style={{ width: '87.3%' }}></div>
                </div>
                <div className="mt-1 text-xs font-mono text-static-dark">
                  <span className="text-phosphor">+2.1%</span> from previous period
                </div>
              </div>
              
              <div>
                <div className="text-xs font-mono text-static mb-1">ANOMALY PREDICTION</div>
                <div className="text-2xl font-alien text-danger mb-2">23.7%</div>
                <div className="h-1 w-full bg-obsidian">
                  <div className="h-full bg-danger" style={{ width: '23.7%' }}></div>
                </div>
                <div className="mt-1 text-xs font-mono text-static-dark">
                  <span className="text-danger">+8.5%</span> from baseline threshold
                </div>
              </div>
              
              <div>
                <div className="text-xs font-mono text-static mb-1">RESOURCE UTILIZATION</div>
                <div className="text-2xl font-alien text-phosphor mb-2">92.1%</div>
                <div className="h-1 w-full bg-obsidian">
                  <div className="h-full bg-phosphor" style={{ width: '92.1%' }}></div>
                </div>
                <div className="mt-1 text-xs font-mono text-static-dark">
                  <span className="text-phosphor">+4.3%</span> from expected allocation
                </div>
              </div>
            </div>
          </div>
          
          <div className="col-span-12 lg:col-span-6 bg-obsidian-light rounded-sm border border-amber p-4">
            <h3 className="text-amber font-alien text-sm mb-4">EXECUTIVE INTELLIGENCE</h3>
            
            <div className="space-y-3">
              <div className="p-3 bg-obsidian rounded-sm">
                <div className="flex justify-between items-center mb-1">
                  <div className="text-xs font-mono text-amber">PRIORITY ALERT</div>
                  <div className="text-xs font-mono text-static-dark">07:15:22</div>
                </div>
                <p className="text-xs font-mono text-static">
                  Manufacturing sequence C-7 anomaly may be related to new firmware deployment. 
                  <span className="text-danger"> Potential for cascading failures in sectors C & D.</span> 
                  Immediate investigation required.
                </p>
              </div>
              
              <div className="p-3 bg-obsidian rounded-sm">
                <div className="flex justify-between items-center mb-1">
                  <div className="text-xs font-mono text-phosphor">STRATEGIC UPDATE</div>
                  <div className="text-xs font-mono text-static-dark">YESTERDAY</div>
                </div>
                <p className="text-xs font-mono text-static">
                  Q3 automation goals ahead of schedule by 7.2%. 
                  <span className="text-phosphor"> Resource allocation optimized across all production lines.</span> 
                  Continue current implementation strategy.
                </p>
              </div>
              
              <div className="p-3 bg-obsidian rounded-sm">
                <div className="flex justify-between items-center mb-1">
                  <div className="text-xs font-mono text-amber">SECURITY NOTICE</div>
                  <div className="text-xs font-mono text-static-dark">2 DAYS AGO</div>
                </div>
                <p className="text-xs font-mono text-static">
                  Unusual access pattern detected from external network. 
                  <span className="classified text-amber"> Multiple failed authentication attempts traced to IP block 192.68.X.X.</span> 
                  Security protocols engaged.
                </p>
              </div>
            </div>
          </div>
          
          <div className="col-span-12 bg-obsidian-light rounded-sm border border-amber p-4">
            <h3 className="text-amber font-alien text-sm mb-4">PREDICTIVE ANALYSIS</h3>
            
            <div className="relative" style={{ height: "200px" }}>
              {/* Mock visualization of prediction model */}
              <div className="absolute inset-0">
                <div 
                  className="absolute inset-0 opacity-30 bg-obsidian" 
                  style={{ backgroundImage: "radial-gradient(circle, rgba(255,174,0,0.1) 1px, transparent 1px)", backgroundSize: "15px 15px" }}
                ></div>
                
                {/* Stylized graph */}
                <svg width="100%" height="100%" viewBox="0 0 800 200" preserveAspectRatio="none">
                  {/* Grid lines */}
                  <line x1="0" y1="50" x2="800" y2="50" stroke="#333333" strokeWidth="1" strokeDasharray="4 4" />
                  <line x1="0" y1="100" x2="800" y2="100" stroke="#333333" strokeWidth="1" strokeDasharray="4 4" />
                  <line x1="0" y1="150" x2="800" y2="150" stroke="#333333" strokeWidth="1" strokeDasharray="4 4" />
                  
                  {/* Current data line */}
                  <polyline points="0,150 100,120 200,140 300,100 400,90 500,70 600,50 700,30 800,20" fill="none" stroke="#00FF9C" strokeWidth="2" />
                  
                  {/* Prediction zone (slightly transparent) */}
                  <path d="M600,50 L700,30 L800,20 L800,200 L600,200 Z" fill="#00FF9C" fillOpacity="0.1" />
                  
                  {/* Anomaly indicator */}
                  <circle cx="300" cy="100" r="5" fill="#FF4D4D" />
                  
                  {/* Prediction line (dashed) */}
                  <polyline points="600,50 650,40 700,25 750,15 800,10" fill="none" stroke="#FFAE00" strokeWidth="2" strokeDasharray="5 3" />
                </svg>
                
                {/* Labels */}
                <div className="absolute bottom-0 left-0 text-xs font-mono text-static-dark">NOW</div>
                <div className="absolute bottom-0 right-0 text-xs font-mono text-amber">PREDICTION</div>
                <div className="absolute top-0 right-0 text-xs font-mono text-phosphor">OPTIMAL</div>
                <div className="absolute top-1/2 right-0 text-xs font-mono text-static-dark">THRESHOLD</div>
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="p-2 bg-obsidian rounded-sm">
                <div className="text-xs font-mono text-static mb-1">FORECAST CONFIDENCE</div>
                <div className="text-lg font-alien text-phosphor">88.4%</div>
              </div>
              <div className="p-2 bg-obsidian rounded-sm">
                <div className="text-xs font-mono text-static mb-1">PREDICTION WINDOW</div>
                <div className="text-lg font-alien text-amber">72h</div>
              </div>
              <div className="p-2 bg-obsidian rounded-sm">
                <div className="text-xs font-mono text-static mb-1">ANOMALY LIKELIHOOD</div>
                <div className="text-lg font-alien text-danger">17.3%</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ClassifiedMode;
