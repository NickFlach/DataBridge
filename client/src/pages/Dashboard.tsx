import React, { useEffect, useState } from 'react';
import Header from '@/components/Header';
import LiveOpsFeed from '@/components/LiveOpsFeed';
import SystemVitals from '@/components/SystemVitals';
import TeamStatus from '@/components/TeamStatus';
import MissionObjectives from '@/components/MissionObjectives';
import SituationalMap from '@/components/SituationalMap';
import EncryptedComms from '@/components/EncryptedComms';
import ClassifiedMode from '@/components/ClassifiedMode';
import { useWebSocket } from '@/lib/websocket';
import { Scanline } from '@/components/ui/scanline';

const Dashboard: React.FC = () => {
  const [classifiedMode, setClassifiedMode] = useState(false);
  const { connected } = useWebSocket();

  return (
    <>
      <Scanline />
      <div className="min-h-screen overflow-x-hidden">
        <Header 
          onClassifiedMode={() => setClassifiedMode(true)}
          connectionStatus={connected ? 'connected' : 'disconnected'}
        />
        
        <main className="container mx-auto p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            
            {/* First Column: Live Ops Feed + Team Status */}
            <div className="md:col-span-1 space-y-4">
              <LiveOpsFeed />
              <TeamStatus />
            </div>
            
            {/* Second Column: System Vitals + Mission Objectives */}
            <div className="md:col-span-1 space-y-4">
              <SystemVitals />
              <MissionObjectives />
            </div>
            
            {/* Third & Fourth Columns: Situational Map + Encrypted Comms */}
            <div className="md:col-span-2 space-y-4">
              <SituationalMap />
              <EncryptedComms />
            </div>
          </div>
        </main>
        
        {classifiedMode && (
          <ClassifiedMode 
            onClose={() => setClassifiedMode(false)}
            onAccess={() => setClassifiedMode(false)}
          />
        )}
      </div>
    </>
  );
};

export default Dashboard;
