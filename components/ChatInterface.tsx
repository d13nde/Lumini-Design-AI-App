import React, { useState, useRef, useEffect } from 'react';
import { Send, Wand2, ShoppingBag, Loader2, ArrowRight } from 'lucide-react';
import { ChatMessage, GroundingChunk } from '../types';

interface ChatInterfaceProps {
  chatHistory: ChatMessage[];
  onSendMessage: (text: string, isImageRequest: boolean) => void;
  isLoading: boolean;
  groundingChunks?: GroundingChunk[];
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ 
  chatHistory, 
  onSendMessage, 
  isLoading,
  groundingChunks 
}) => {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatHistory, isLoading]);

  const handleSubmit = (e: React.FormEvent, isVisualize: boolean) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendMessage(input, isVisualize);
    setInput('');
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-l border-slate-800">
      <div className="p-4 border-b border-slate-800 bg-slate-900/50 backdrop-blur">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Wand2 className="w-5 h-5 text-indigo-400" />
          Design Assistant
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Ask for advice or refine the look.
        </p>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
        {chatHistory.length === 0 && (
          <div className="text-center text-slate-500 mt-8">
            <p className="mb-2">Try asking:</p>
            <div className="space-y-2 text-sm">
              <button onClick={() => setInput("Make the rug blue")} className="block w-full bg-slate-800 p-2 rounded hover:bg-slate-700 transition">"Make the rug blue"</button>
              <button onClick={() => setInput("Add a mid-century modern chair")} className="block w-full bg-slate-800 p-2 rounded hover:bg-slate-700 transition">"Add a mid-century modern chair"</button>
              <button onClick={() => setInput("Where can I buy a lamp like that?")} className="block w-full bg-slate-800 p-2 rounded hover:bg-slate-700 transition">"Where can I buy a lamp like that?"</button>
            </div>
          </div>
        )}

        {chatHistory.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div 
              className={`max-w-[85%] rounded-2xl p-3 text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-br-none' 
                  : 'bg-slate-800 text-slate-200 rounded-bl-none'
              }`}
            >
              {msg.text}
              {/* Render grounding links if this message is the latest model response and chunks exist (simplified) */}
              {/* Ideally we attach chunks to the message object. For this demo, we assume chunks belong to the last model message. */}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-slate-800 p-3 rounded-2xl rounded-bl-none flex items-center gap-2 text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-xs">Thinking...</span>
            </div>
          </div>
        )}

        {/* Display grounding links if available separately for clarity */}
        {groundingChunks && groundingChunks.length > 0 && (
          <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-700 mt-2">
            <h4 className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1">
              <ShoppingBag className="w-3 h-3" /> Sources
            </h4>
            <div className="space-y-2">
              {groundingChunks.map((chunk, idx) => chunk.web && (
                <a 
                  key={idx} 
                  href={chunk.web.uri} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-between text-xs text-indigo-300 hover:text-indigo-200 bg-slate-800 p-2 rounded transition"
                >
                  <span className="truncate flex-1 mr-2">{chunk.web.title}</span>
                  <ArrowRight className="w-3 h-3 flex-shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-slate-800 bg-slate-900">
        <form 
          className="flex flex-col gap-2"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe changes or ask for links..."
            className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none h-20"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e, false);
              }
            }}
          />
          <div className="flex gap-2">
            <button
              onClick={(e) => handleSubmit(e, true)}
              disabled={isLoading || !input.trim()}
              className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg py-2 px-4 text-xs font-medium transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Generate a new image based on this prompt"
            >
              <Wand2 className="w-3 h-3" />
              Visualize
            </button>
            <button
              onClick={(e) => handleSubmit(e, false)}
              disabled={isLoading || !input.trim()}
              className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg py-2 px-4 text-xs font-medium transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Chat for advice and shopping links"
            >
              <Send className="w-3 h-3" />
              Chat
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
