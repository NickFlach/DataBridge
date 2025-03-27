import { useState } from "react";
import { motion } from "framer-motion";
import { useEncryptedComms } from "@/hooks/useEncryptedComms";
import VoynichGlyph from "./VoynichGlyph";
import { Message } from "@/types";
import { Send } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const EncryptedComms = () => {
  const { messages, sendMessage, isLoading } = useEncryptedComms();
  const { user } = useAuth();
  const [newMessage, setNewMessage] = useState("");

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim()) {
      sendMessage(newMessage);
      setNewMessage("");
    }
  };

  // Function to format timestamp
  const formatTimestamp = (timestamp: Date) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  return (
    <motion.div 
      className="col-span-12 lg:col-span-6 bg-obsidian-light rounded-sm border border-obsidian-light overflow-hidden flex flex-col"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
    >
      <div className="p-3 border-b border-obsidian flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <VoynichGlyph symbol="⊗" color="phosphor" />
          <h2 className="text-phosphor font-alien text-sm">ENCRYPTED COMMS</h2>
        </div>
        <div className="flex items-center space-x-2">
          <div className="text-xs font-mono text-static-dark">ENCRYPTION: <span className="text-phosphor">ACTIVE</span></div>
        </div>
      </div>
      
      <div className="flex-grow overflow-y-auto p-3 space-y-3">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <div className="w-6 h-6 border-2 border-phosphor border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-static-dark text-xs">NO MESSAGES</p>
            <p className="text-static-dark text-xs mt-2">COMMUNICATIONS CHANNEL SECURE</p>
          </div>
        ) : (
          messages.map((message: Message) => {
            const isCurrentUser = message.senderId === user?.id;
            
            if (isCurrentUser) {
              return (
                <div key={message.id} className="flex justify-end">
                  <div className="bg-phosphor bg-opacity-10 max-w-[80%] p-2 rounded-sm">
                    <div className="text-xs font-mono text-static-dark mb-1">
                      {message.senderName} (YOU) • {formatTimestamp(message.timestamp)}
                    </div>
                    <p className="text-xs font-mono text-phosphor">{message.content}</p>
                  </div>
                </div>
              );
            } else {
              return (
                <div key={message.id} className="flex">
                  <div className="w-7 h-7 rounded-full bg-obsidian-dark flex items-center justify-center overflow-hidden mr-2 flex-shrink-0 mt-1">
                    <span className={`text-${message.senderColor} text-xs`}>{message.senderInitials}</span>
                  </div>
                  <div className="bg-obsidian max-w-[80%] p-2 rounded-sm">
                    <div className="text-xs font-mono text-static-dark mb-1">
                      {message.senderName} • {formatTimestamp(message.timestamp)}
                    </div>
                    <p className="text-xs font-mono text-static">
                      {message.isClassified ? (
                        <span className="classified text-amber">{message.content}</span>
                      ) : (
                        message.content
                      )}
                    </p>
                  </div>
                </div>
              );
            }
          })
        )}
      </div>
      
      <form onSubmit={handleSendMessage} className="p-2 border-t border-obsidian flex">
        <input 
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Enter encrypted message..." 
          className="w-full bg-obsidian text-static font-mono text-xs p-2 focus:outline-none border border-obsidian-light focus:border-phosphor transition" 
        />
        <button 
          type="submit"
          className="ml-2 px-3 bg-phosphor bg-opacity-10 text-phosphor flex items-center justify-center hover:bg-opacity-20 transition"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </motion.div>
  );
};

export default EncryptedComms;
