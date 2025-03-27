import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useWebSocket } from '@/lib/websocket';
import { MapNode, SituationalMapData } from '@/types';
import * as d3 from 'd3';

const SituationalMap: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapData, setMapData] = useState<SituationalMapData>({
    nodes: [],
    connections: []
  });
  const [zoom, setZoom] = useState(1);
  
  const { socket } = useWebSocket();
  
  // Fetch map data
  const { data } = useQuery<SituationalMapData>({
    queryKey: ['/api/situational-map'],
  });
  
  useEffect(() => {
    if (data) {
      setMapData(data);
    }
  }, [data]);
  
  // Listen for map updates
  useEffect(() => {
    if (!socket) return;
    
    const handleMessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data);
      if (data.type === 'MAP_UPDATE') {
        setMapData(data.mapData);
      }
    };
    
    socket.addEventListener('message', handleMessage);
    return () => {
      socket.removeEventListener('message', handleMessage);
    };
  }, [socket]);
  
  // Render the map using D3
  useEffect(() => {
    if (!svgRef.current || !mapData.nodes.length) return;
    
    const width = containerRef.current?.clientWidth || 800;
    const height = containerRef.current?.clientHeight || 500;
    
    // Clear existing SVG
    d3.select(svgRef.current).selectAll('*').remove();
    
    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height);
    
    // Create grid lines
    const gridSize = 50;
    const numHorizontalLines = Math.ceil(height / gridSize);
    const numVerticalLines = Math.ceil(width / gridSize);
    
    const gridGroup = svg.append('g').attr('class', 'grid');
    
    // Horizontal grid lines
    for (let i = 0; i <= numHorizontalLines; i++) {
      gridGroup.append('line')
        .attr('x1', 0)
        .attr('y1', i * gridSize)
        .attr('x2', width)
        .attr('y2', i * gridSize)
        .attr('stroke', 'rgba(0, 255, 156, 0.05)')
        .attr('stroke-width', 1);
    }
    
    // Vertical grid lines
    for (let i = 0; i <= numVerticalLines; i++) {
      gridGroup.append('line')
        .attr('x1', i * gridSize)
        .attr('y1', 0)
        .attr('x2', i * gridSize)
        .attr('y2', height)
        .attr('stroke', 'rgba(0, 255, 156, 0.05)')
        .attr('stroke-width', 1);
    }
    
    // Create radar circles
    const centerX = width / 2;
    const centerY = height / 2;
    const radarGroup = svg.append('g').attr('class', 'radar');
    
    const radarRadii = [width * 0.4, width * 0.3, width * 0.2, width * 0.1];
    radarRadii.forEach((radius, i) => {
      radarGroup.append('circle')
        .attr('cx', centerX)
        .attr('cy', centerY)
        .attr('r', radius)
        .attr('fill', 'none')
        .attr('stroke', `rgba(0, 255, 156, ${0.1 + i * 0.05})`)
        .attr('stroke-width', 1);
    });
    
    // Radar sweep line
    const sweepGroup = radarGroup.append('g')
      .attr('transform', `translate(${centerX}, ${centerY})`)
      .style('transform-origin', 'center');
    
    sweepGroup.append('line')
      .attr('x1', 0)
      .attr('y1', 0)
      .attr('x2', 0)
      .attr('y2', -width * 0.4)
      .attr('stroke', 'rgba(0, 255, 156, 0.5)')
      .attr('stroke-width', 1)
      .style('transform-origin', 'center')
      .attr('class', 'glyph-rotate');
    
    // Draw connections
    const connectionsGroup = svg.append('g').attr('class', 'connections');
    
    mapData.connections.forEach(connection => {
      const source = mapData.nodes.find(n => n.id === connection.sourceId);
      const target = mapData.nodes.find(n => n.id === connection.targetId);
      
      if (source && target) {
        const getColor = (type: string) => {
          switch (type) {
            case 'alert': return 'rgba(255, 59, 48, 0.2)';
            case 'warning': return 'rgba(255, 183, 0, 0.2)';
            default: return 'rgba(0, 255, 156, 0.2)';
          }
        };
        
        connectionsGroup.append('line')
          .attr('x1', source.x * width)
          .attr('y1', source.y * height)
          .attr('x2', target.x * width)
          .attr('y2', target.y * height)
          .attr('stroke', getColor(connection.type))
          .attr('stroke-width', 1)
          .attr('stroke-dasharray', '5,5');
      }
    });
    
    // Draw nodes
    const nodesGroup = svg.append('g').attr('class', 'nodes');
    
    mapData.nodes.forEach(node => {
      const nodeGroup = nodesGroup.append('g')
        .attr('transform', `translate(${node.x * width}, ${node.y * height})`);
      
      const getNodeColor = (type: string) => {
        switch (type) {
          case 'alert': return '#FF3B30';
          case 'warning': return '#FFB700';
          default: return '#00FF9C';
        }
      };
      
      const color = getNodeColor(node.type);
      
      // Outer circle
      nodeGroup.append('circle')
        .attr('r', node.size * 20)
        .attr('fill', `rgba(${color.slice(1).match(/.{2}/g)!.map(hex => parseInt(hex, 16)).join(', ')}, 0.1)`)
        .attr('stroke', `rgba(${color.slice(1).match(/.{2}/g)!.map(hex => parseInt(hex, 16)).join(', ')}, 0.3)`)
        .attr('stroke-width', 1);
      
      // Inner pulse circle
      const pulseCircle = nodeGroup.append('circle')
        .attr('r', node.size * 10)
        .attr('fill', `rgba(${color.slice(1).match(/.{2}/g)!.map(hex => parseInt(hex, 16)).join(', ')}, 0.3)`)
        .attr('class', 'animate-pulse-slow');
      
      // Node label
      nodeGroup.append('text')
        .attr('y', -node.size * 25)
        .attr('text-anchor', 'middle')
        .attr('fill', color)
        .attr('font-size', '10px')
        .attr('font-family', '"JetBrains Mono", monospace')
        .text(node.name);
    });
    
    // Legend
    const legendGroup = svg.append('g')
      .attr('class', 'legend')
      .attr('transform', `translate(${width - 120}, 20)`);
    
    legendGroup.append('rect')
      .attr('width', 110)
      .attr('height', 72)
      .attr('fill', 'rgba(18, 18, 18, 0.8)')
      .attr('rx', 4);
    
    const legendItems = [
      { label: 'Active Node', color: '#00FF9C' },
      { label: 'Warning Status', color: '#FFB700' },
      { label: 'Critical Alert', color: '#FF3B30' }
    ];
    
    legendItems.forEach((item, i) => {
      const itemGroup = legendGroup.append('g')
        .attr('transform', `translate(10, ${15 + i * 20})`);
      
      itemGroup.append('circle')
        .attr('r', 4)
        .attr('fill', item.color);
      
      itemGroup.append('text')
        .attr('x', 10)
        .attr('y', 4)
        .attr('font-size', '10px')
        .attr('fill', 'rgba(240, 240, 240, 0.8)')
        .text(item.label);
    });
    
  }, [mapData, zoom]);
  
  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.2, 2));
  };
  
  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 0.2, 0.5));
  };
  
  const handleReset = () => {
    setZoom(1);
  };
  
  return (
    <div className="panel rounded-lg p-4 h-[calc(55vh-2rem)]">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-phosphor-500 font-mono text-sm uppercase tracking-wider">
          <i className="fas fa-map mr-2"></i> Situational Map
        </h2>
        <div className="flex space-x-2">
          <button className="text-xs text-static-100/60 hover:text-phosphor-500 transition-colors">
            <i className="fas fa-expand-arrows-alt"></i>
          </button>
          <button className="text-xs text-static-100/60 hover:text-phosphor-500 transition-colors">
            <i className="fas fa-filter"></i>
          </button>
        </div>
      </div>
      
      <div 
        ref={containerRef}
        className="h-[calc(100%-2rem)] bg-obsidian-800/50 rounded-lg relative overflow-hidden border border-obsidian-700"
        style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
      >
        <svg ref={svgRef} className="w-full h-full"></svg>
        
        {/* Map controls */}
        <div className="absolute bottom-4 right-4 flex space-x-2">
          <button 
            onClick={handleZoomIn}
            className="bg-obsidian-900/80 text-static-100/60 hover:text-phosphor-500 p-2 rounded"
          >
            <i className="fas fa-plus"></i>
          </button>
          <button 
            onClick={handleZoomOut}
            className="bg-obsidian-900/80 text-static-100/60 hover:text-phosphor-500 p-2 rounded"
          >
            <i className="fas fa-minus"></i>
          </button>
          <button 
            onClick={handleReset}
            className="bg-obsidian-900/80 text-static-100/60 hover:text-phosphor-500 p-2 rounded"
          >
            <i className="fas fa-arrows-alt"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SituationalMap;
