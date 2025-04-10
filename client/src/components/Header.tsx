import React, { useEffect, useState } from 'react';
import { Link } from 'wouter';
import LogoGlyph from './icons/LogoGlyph';

interface HeaderProps {
  onClassifiedMode: () => void;
  connectionStatus: 'connected' | 'disconnected';
}

const Header: React.FC<HeaderProps> = ({ onClassifiedMode, connectionStatus }) => {
  const [currentTime, setCurrentTime] = useState('--:--:-- UTC');
  
  useEffect(() => {
    const updateSystemTime = () => {
      const now = new Date();
      const timeString = now.toTimeString().split(' ')[0] + ' UTC';
      setCurrentTime(timeString);
    };
    
    const intervalId = setInterval(updateSystemTime, 1000);
    updateSystemTime(); // Initial call
    
    return () => clearInterval(intervalId);
  }, []);
  
  return (
    <header className="p-4 bg-obsidian-900 border-b border-phosphor-500/20">
      <div className="container mx-auto flex flex-wrap items-center justify-between">
        {/* Logo */}
        <div className="flex items-center space-x-2">
          <div className="h-8 w-8 rounded-full bg-phosphor-500/10 border border-phosphor-500/30 flex items-center justify-center">
            <div className="h-6 w-6 animate-spin-slow">
              <LogoGlyph />
            </div>
          </div>
          <h1 className="text-static-100 text-xl font-mono font-bold">
            ESCO <span className="text-phosphor-500">NEXUS</span>
          </h1>
        </div>
        
        {/* System Time */}
        <div className="font-mono text-sm text-static-100/80">
          <span id="time-display" className="tracking-wider">{currentTime}</span>
          <span className={`ml-3 inline-block h-2 w-2 rounded-full ${connectionStatus === 'connected' ? 'bg-phosphor-500' : 'bg-danger'} animate-pulse`}></span>
        </div>
        
        {/* Navigation */}
        <nav className="hidden md:flex items-center space-x-6">
          <Link href="/" className="text-phosphor-500 font-mono text-sm border-b border-phosphor-500/50 pb-1">COMMAND CENTER</Link>
          <Link href="/project-management" className="text-static-100/60 font-mono text-sm hover:text-phosphor-500 transition-colors">PROJECT MANAGEMENT</Link>
          <Link href="#archives" className="text-static-100/60 font-mono text-sm hover:text-phosphor-500 transition-colors">ARCHIVES</Link>
          <Link href="#profiles" className="text-static-100/60 font-mono text-sm hover:text-phosphor-500 transition-colors">PROFILES</Link>
          <Link href="#protocols" className="text-static-100/60 font-mono text-sm hover:text-phosphor-500 transition-colors">PROTOCOLS</Link>
        </nav>
        
        {/* Controls */}
        <div className="flex items-center space-x-4">
          <button 
            onClick={onClassifiedMode}
            className="text-amber-500 border border-amber-500/30 bg-amber-500/10 rounded px-3 py-1 text-xs font-mono hover:bg-amber-500/20 transition-all flex items-center space-x-2"
          >
            <i className="fas fa-lock"></i>
            <span>CLASSIFIED MODE</span>
          </button>
          <button className="text-static-100/60 hover:text-static-100 transition-colors">
            <i className="fas fa-cog"></i>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
