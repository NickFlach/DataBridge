import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import VoynichGlyph from "./VoynichGlyph";
import { useWebSocket } from "@/context/WebSocketContext";
import { Plus, Minus, Maximize2, AlertTriangle, BarChart2, Users, Clock } from "lucide-react";

// Map view options
const VIEW_OPTIONS = ["OPERATIONAL", "PROJECT STATUS", "RESOURCES", "ESTIMATION"];

// Marker types
type MarkerType = "project" | "resource" | "alert" | "estimation";

interface MapMarker {
  id: string;
  type: MarkerType;
  x: number;
  y: number;
  label: string;
  status?: "active" | "warning" | "critical" | "completed";
  lastUpdate?: string;
  details?: {
    [key: string]: any;
  };
}

// Industrial Automation and System Integration sample data
const INDUSTRIAL_SAMPLE_MARKERS: MapMarker[] = [
  { 
    id: "P001", 
    type: "project", 
    x: 30, 
    y: 20, 
    label: "SCADA Modernization", 
    status: "active",
    lastUpdate: "2025-04-10T08:30:00Z",
    details: {
      progress: 72,
      budget: 423000,
      team: ["FLAUKOWSKI", "DAVINCI", "MORENO"],
      description: "Upgrading legacy SCADA systems to modern cloud-connected platform",
      sector: "Manufacturing",
      equipment: ["PLCs", "HMIs", "RTUs", "Historian Servers"]
    }
  },
  { 
    id: "P002", 
    type: "project", 
    x: 70, 
    y: 25, 
    label: "Process Automation", 
    status: "warning",
    lastUpdate: "2025-04-09T15:45:00Z", 
    details: {
      progress: 43,
      budget: 185000,
      team: ["WATSON", "MORENO"],
      description: "Installing automated process control systems for chemical plant",
      sector: "Chemical Processing",
      equipment: ["Flow Controllers", "Chemical Sensors", "Automated Valves"]
    }
  },
  { 
    id: "P003", 
    type: "project", 
    x: 55, 
    y: 45, 
    label: "Smart Factory Deployment", 
    status: "active",
    lastUpdate: "2025-04-10T11:15:00Z", 
    details: {
      progress: 61,
      budget: 750000,
      team: ["FLAUKOWSKI", "TORRES", "ZHANG"],
      description: "IoT-enabled factory floor with predictive maintenance",
      sector: "Automotive",
      equipment: ["IoT Sensors", "Edge Computing Units", "Digital Twins"]
    }
  },
  { 
    id: "P004", 
    type: "project", 
    x: 25, 
    y: 60, 
    label: "Energy Management System", 
    status: "completed",
    lastUpdate: "2025-04-07T14:30:00Z", 
    details: {
      progress: 100,
      budget: 320000,
      team: ["CHEN", "WATSON"],
      description: "Smart grid integration with industrial energy monitoring",
      sector: "Energy",
      equipment: ["Smart Meters", "Load Balancers", "Energy Storage Systems"]
    }
  },
  { 
    id: "R001", 
    type: "resource", 
    x: 35, 
    y: 15, 
    label: "Integration Team Alpha", 
    status: "active",
    details: {
      members: 3,
      utilization: 87,
      specialization: "PLC Programming & SCADA Integration",
      equipment: ["Allen-Bradley Tools", "Siemens TIA Portal", "Ignition SCADA"]
    }
  },
  { 
    id: "R002", 
    type: "resource", 
    x: 75, 
    y: 20, 
    label: "Control Systems Team", 
    status: "active",
    details: {
      members: 2,
      utilization: 65,
      specialization: "Process Control & Instrumentation",
      equipment: ["DCS Configurators", "Field Calibrators", "OPC UA Servers"]
    }
  },
  { 
    id: "R003", 
    type: "resource", 
    x: 50, 
    y: 35, 
    label: "IoT Development Team", 
    status: "active",
    details: {
      members: 4,
      utilization: 95,
      specialization: "Industrial IoT & Edge Computing",
      equipment: ["Cloud Development Tools", "Embedded Systems", "MQTT Brokers"]
    }
  },
  { 
    id: "A001", 
    type: "alert", 
    x: 20, 
    y: 70, 
    label: "PLC Communication Failure", 
    status: "critical",
    lastUpdate: "2025-04-10T07:15:00Z",
    details: {
      description: "Primary PLC in Line 3 has lost connectivity",
      relatedProjects: ["P002"],
      impact: "Production halted for processing unit B",
      equipment: "Allen-Bradley ControlLogix L82E",
      failureType: "Network Communication"
    }
  },
  { 
    id: "A002", 
    type: "alert", 
    x: 60, 
    y: 75, 
    label: "Pressure Sensor Drift", 
    status: "warning",
    lastUpdate: "2025-04-10T09:45:00Z",
    details: {
      description: "Pressure readings showing 5% drift compared to redundant sensor",
      relatedProjects: ["P003"],
      impact: "Quality control requires recalibration",
      equipment: "Rosemount 3051S Pressure Transmitter",
      failureType: "Calibration Drift"
    }
  },
  { 
    id: "E001", 
    type: "estimation", 
    x: 65, 
    y: 65, 
    label: "Digital Twin Implementation", 
    status: "active",
    lastUpdate: "2025-04-10T09:30:00Z",
    details: {
      client: "Aerospace Dynamics Inc.",
      value: 295000,
      probability: 78,
      scope: "Digital twin modeling for production line optimization",
      technologies: ["Physics Simulation", "Machine Learning", "Real-time Analytics"],
      timeline: "6 months"
    }
  },
  { 
    id: "E002", 
    type: "estimation", 
    x: 40, 
    y: 80, 
    label: "MES Integration", 
    status: "active",
    lastUpdate: "2025-04-09T16:20:00Z",
    details: {
      client: "Global Pharmaceuticals",
      value: 420000,
      probability: 65,
      scope: "Manufacturing Execution System integration with ERP",
      technologies: ["SAP Integration", "Custom Middleware", "Process Validation"],
      timeline: "9 months"
    }
  }
];

// Import storage utilities at the top level
import { STORAGE_KEYS, retrieveData, storeData } from '@/lib/persistentStorage';

const SituationalMap = () => {
  // Load preferences from persistent storage
  const savedView = retrieveData<string>(STORAGE_KEYS.USER_PREFERENCES + '.mapView');
  const savedZoom = retrieveData<number>(STORAGE_KEYS.USER_PREFERENCES + '.mapZoom');
  
  const [currentView, setCurrentView] = useState<string>(savedView || VIEW_OPTIONS[0]);
  const [zoomLevel, setZoomLevel] = useState<number>(savedZoom || 1);
  const [hoveredMarker, setHoveredMarker] = useState<string | null>(null);
  const { isConnected, sendMessage, lastMessage } = useWebSocket();
  
  // Initialize markers with persistent storage or fallback to sample data
  const initializeMarkers = () => {
    // Try to get stored markers from persistent storage first
    const storedMarkers = retrieveData<MapMarker[]>(STORAGE_KEYS.MAP_MARKERS);
    
    if (storedMarkers && storedMarkers.length > 0) {
      console.log('Loaded map markers from persistent storage:', storedMarkers.length);
      return storedMarkers;
    }
    
    // If no stored markers, use the industrial sample data
    console.log('Using sample industrial markers');
    
    // Save the sample data to storage for future use
    storeData(STORAGE_KEYS.MAP_MARKERS, INDUSTRIAL_SAMPLE_MARKERS);
    
    return INDUSTRIAL_SAMPLE_MARKERS;
  };
  
  const [markers, setMarkers] = useState<MapMarker[]>(initializeMarkers());
  const [selectedMarker, setSelectedMarker] = useState<MapMarker | null>(null);

  // Save preferences when they change
  useEffect(() => {
    storeData(STORAGE_KEYS.USER_PREFERENCES + '.mapView', currentView);
  }, [currentView]);
  
  useEffect(() => {
    storeData(STORAGE_KEYS.USER_PREFERENCES + '.mapZoom', zoomLevel);
  }, [zoomLevel]);
  
  // Handle incoming WebSocket messages that might update the map
  useEffect(() => {
    if (lastMessage) {
      if (lastMessage.type === 'map_update') {
        // Update all markers
        if (lastMessage.data && Array.isArray(lastMessage.data.markers)) {
          const newMarkers = lastMessage.data.markers as MapMarker[];
          setMarkers(newMarkers);
          // Also update persistent storage
          storeData(STORAGE_KEYS.MAP_MARKERS, newMarkers);
        }
      } 
      else if (lastMessage.type === 'project_update') {
        // Update a single marker
        if (lastMessage.data && lastMessage.data.marker) {
          const updatedMarker = lastMessage.data.marker as MapMarker;
          
          setMarkers(prevMarkers => {
            // Find and replace the updated marker
            const newMarkers = prevMarkers.map(marker => 
              marker.id === updatedMarker.id ? updatedMarker : marker
            );
            
            // Also update persistent storage
            storeData(STORAGE_KEYS.MAP_MARKERS, newMarkers);
            
            return newMarkers;
          });
        }
      }
    }
  }, [lastMessage]);

  // Handle zoom controls
  const handleZoomIn = () => {
    if (zoomLevel < 2) setZoomLevel(zoomLevel + 0.25);
  };

  const handleZoomOut = () => {
    if (zoomLevel > 0.5) setZoomLevel(zoomLevel - 0.25);
  };

  const handleResetZoom = () => {
    setZoomLevel(1);
  };

  // Handle view switching
  const handleViewChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCurrentView(e.target.value);
    setSelectedMarker(null); // Clear selection when changing views
  };

  // Filter markers based on the current view
  const getVisibleMarkers = () => {
    switch (currentView) {
      case 'PROJECT STATUS':
        return markers.filter(marker => marker.type === 'project');
      case 'RESOURCES':
        return markers.filter(marker => marker.type === 'resource');
      case 'ESTIMATION':
        return markers.filter(marker => marker.type === 'estimation');
      default:
        return markers; // OPERATIONAL view shows all
    }
  };

  // Handle marker selection
  const handleMarkerClick = (marker: MapMarker) => {
    setSelectedMarker(marker);
    // In a real implementation, we might also send a WebSocket message to notify other users
    if (isConnected) {
      sendMessage({
        type: 'map_selection',
        data: {
          markerId: marker.id,
          userId: 1, // This would be the actual user ID in a real implementation
          timestamp: new Date().toISOString()
        }
      });
    }
  };

  // Format time for display
  const formatTime = (timeString?: string) => {
    if (!timeString) return 'Unknown';
    const date = new Date(timeString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Get marker color based on status
  const getMarkerColor = (status?: string) => {
    switch (status) {
      case 'active': return 'bg-phosphor';
      case 'warning': return 'bg-amber';
      case 'critical': return 'bg-danger';
      case 'completed': return 'bg-static';
      default: return 'bg-static-dark';
    }
  };

  // Get marker icon based on type
  const getMarkerIcon = (type: MarkerType) => {
    switch (type) {
      case 'project': return <BarChart2 className="h-3 w-3" />;
      case 'resource': return <Users className="h-3 w-3" />;
      case 'alert': return <AlertTriangle className="h-3 w-3" />;
      case 'estimation': return <Clock className="h-3 w-3" />;
    }
  };

  return (
    <motion.div 
      className="bg-obsidian-light rounded-sm border border-obsidian-light overflow-hidden flex flex-col"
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
          
          {/* Map visualization - grid layout with dynamic markers */}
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
            
            {/* Dynamic Project and Resource Markers */}
            {getVisibleMarkers().map(marker => (
              <div 
                key={marker.id}
                className={`absolute cursor-pointer group ${hoveredMarker === marker.id ? 'z-10' : 'z-0'}`}
                style={{ 
                  top: `${marker.y}%`, 
                  left: `${marker.x}%`,
                  transform: 'translate(-50%, -50%)'
                }}
                onClick={() => handleMarkerClick(marker)}
                onMouseEnter={() => setHoveredMarker(marker.id)}
                onMouseLeave={() => setHoveredMarker(null)}
              >
                {/* Marker dot with appropriate styling based on type and status */}
                <div className={`w-4 h-4 ${getMarkerColor(marker.status)} rounded-full flex items-center justify-center 
                  ${marker.status === 'active' ? 'animate-glow' : marker.status === 'critical' ? 'animate-pulse' : ''}`}>
                  {getMarkerIcon(marker.type)}
                </div>
                
                {/* Marker label */}
                <div className={`absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs font-mono whitespace-nowrap
                  ${marker.type === 'project' ? 'text-phosphor' : 
                    marker.type === 'resource' ? 'text-amber' : 
                    marker.type === 'alert' ? 'text-danger' : 'text-static'}`}>
                  {marker.id}
                </div>
                
                {/* Hover tooltip */}
                <div className={`absolute top-full left-1/2 transform -translate-x-1/2 mt-1 px-2 py-1 bg-obsidian border border-static-dark
                  text-xs font-mono rounded shadow-lg pointer-events-none transition-opacity duration-200 
                  ${hoveredMarker === marker.id ? 'opacity-100' : 'opacity-0'}`}>
                  <div className="text-amber">{marker.label}</div>
                  <div className="text-static-dark">{marker.status}</div>
                  {marker.lastUpdate && (
                    <div className="text-static-dark">{formatTime(marker.lastUpdate)}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
          
          {/* Selected marker details panel */}
          {selectedMarker && (
            <div className="absolute right-4 top-4 w-64 bg-obsidian-dark border border-obsidian-light rounded shadow-lg z-20">
              <div className="p-3 border-b border-obsidian-light flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {getMarkerIcon(selectedMarker.type)}
                  <h3 className="text-amber font-mono text-sm">{selectedMarker.id}</h3>
                </div>
                <button 
                  onClick={() => setSelectedMarker(null)}
                  className="text-static-dark hover:text-static text-xs"
                >×</button>
              </div>
              <div className="p-3">
                <div className="mb-2">
                  <div className="text-phosphor font-mono text-sm">{selectedMarker.label}</div>
                  <div className="text-static-dark text-xs flex items-center mt-1">
                    <span className={`h-2 w-2 rounded-full ${getMarkerColor(selectedMarker.status)} mr-2`}></span>
                    <span className="capitalize">{selectedMarker.status}</span>
                  </div>
                </div>
                
                {selectedMarker.lastUpdate && (
                  <div className="flex items-center text-xs text-static-dark mb-2">
                    <Clock className="h-3 w-3 mr-2" />
                    <span>Last updated: {formatTime(selectedMarker.lastUpdate)}</span>
                  </div>
                )}
                
                {selectedMarker.details && (
                  <div className="border-t border-obsidian-light pt-2 mt-2">
                    {selectedMarker.type === 'project' && (
                      <>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-static-dark">Progress:</span>
                          <span className="text-phosphor">{selectedMarker.details.progress}%</span>
                        </div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-static-dark">Budget:</span>
                          <span className="text-amber">${selectedMarker.details.budget?.toLocaleString()}</span>
                        </div>
                        {selectedMarker.details.team && (
                          <div className="text-xs mb-1">
                            <span className="text-static-dark">Team:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {selectedMarker.details.team.map((member: string, idx: number) => (
                                <span key={idx} className="bg-obsidian px-1 rounded text-phosphor">{member}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                    
                    {selectedMarker.type === 'resource' && (
                      <>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-static-dark">Members:</span>
                          <span className="text-phosphor">{selectedMarker.details.members}</span>
                        </div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-static-dark">Utilization:</span>
                          <span className="text-amber">{selectedMarker.details.utilization}%</span>
                        </div>
                      </>
                    )}
                    
                    {selectedMarker.type === 'alert' && (
                      <>
                        <div className="text-xs mb-1 text-danger">{selectedMarker.details.description}</div>
                        {selectedMarker.details.relatedProjects && (
                          <div className="text-xs mb-1">
                            <span className="text-static-dark">Related:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {selectedMarker.details.relatedProjects.map((id: string, idx: number) => (
                                <span key={idx} className="bg-obsidian px-1 rounded text-phosphor">{id}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                    
                    {selectedMarker.type === 'estimation' && (
                      <>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-static-dark">Client:</span>
                          <span className="text-phosphor">{selectedMarker.details.client}</span>
                        </div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-static-dark">Value:</span>
                          <span className="text-amber">${selectedMarker.details.value?.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-static-dark">Probability:</span>
                          <span className="text-phosphor">{selectedMarker.details.probability}%</span>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          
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
