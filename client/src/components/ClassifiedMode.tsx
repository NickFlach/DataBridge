import React, { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

interface ClassifiedModeProps {
  onClose: () => void;
  onAccess: () => void;
}

const ClassifiedMode: React.FC<ClassifiedModeProps> = ({ onClose, onAccess }) => {
  const [accessCode, setAccessCode] = useState('');
  const { toast } = useToast();
  
  const handleAccess = async () => {
    try {
      const response = await fetch('/api/classified/access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ accessCode }),
      });
      
      if (response.ok) {
        toast({
          title: "Access Granted",
          description: "Classified information access confirmed.",
          variant: "default",
        });
        onAccess();
      } else {
        toast({
          title: "Access Denied",
          description: "Invalid access code. Security protocols engaged.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "System Error",
        description: "Unable to process request. Try again later.",
        variant: "destructive",
      });
    }
  };
  
  return (
    <div className="fixed inset-0 bg-obsidian-950/90 z-50 flex items-center justify-center">
      <div className="flex flex-col items-center justify-center space-y-6">
        <div className="text-amber-500 text-6xl mb-4">
          <i className="fas fa-lock"></i>
        </div>
        <h2 className="text-xl text-static-100 font-mono font-bold tracking-wider">CLASSIFIED MODE</h2>
        <p className="text-static-100/60 text-center max-w-md">
          Enter access code to view classified information and advanced analytics.
        </p>
        <div className="flex space-x-4 mt-4">
          <input 
            type="password" 
            className="bg-obsidian-800 border border-amber-500/30 rounded px-4 py-2 text-static-100 focus:border-amber-500 focus:outline-none font-mono tracking-widest" 
            placeholder="• • • • • •" 
            maxLength={6}
            value={accessCode}
            onChange={(e) => setAccessCode(e.target.value)}
          />
          <button 
            onClick={handleAccess}
            className="bg-amber-500 text-obsidian-900 px-4 py-2 rounded font-mono font-bold hover:bg-amber-600 transition-colors"
          >
            ACCESS
          </button>
        </div>
        <button 
          onClick={onClose}
          className="text-static-100/60 text-sm hover:text-static-100 transition-colors mt-4"
        >
          CANCEL
        </button>
      </div>
    </div>
  );
};

export default ClassifiedMode;
