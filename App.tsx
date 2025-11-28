import React, { useState, useCallback } from 'react';
import { Upload, Image as ImageIcon, Sparkles, Layout, RotateCcw } from 'lucide-react';
import { CompareSlider } from './components/CompareSlider';
import { ChatInterface } from './components/ChatInterface';
import { generateRoomStyle, editRoomImage, chatWithConsultant } from './services/geminiService';
import { ChatMessage, AppState, GroundingChunk, GeneratedImage } from './types';
import { v4 as uuidv4 } from 'uuid'; // We'll implement a simple ID generator since we can't import uuid

// Simple UUID generator since we can't rely on external packages besides those specified
const simpleId = () => Math.random().toString(36).substr(2, 9);

const PRESET_STYLES = [
  { id: 'modern', name: 'Modern', label: 'Mid-Century Modern' },
  { id: 'scandi', name: 'Scandi', label: 'Scandinavian' },
  { id: 'industrial', name: 'Industrial', label: 'Industrial Loft' },
  { id: 'boho', name: 'Boho', label: 'Bohemian Chic' },
  { id: 'minimalist', name: 'Minimal', label: 'Minimalist' },
];

export default function App() {
  const [appState, setAppState] = useState<AppState>(AppState.UPLOAD);
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null); // The modified image
  const [isLoading, setIsLoading] = useState(false);
  
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [groundingChunks, setGroundingChunks] = useState<GroundingChunk[]>([]);
  
  // Style generation state
  const [generatedStyles, setGeneratedStyles] = useState<GeneratedImage[]>([]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setOriginalImage(base64);
        setCurrentImage(base64); // Initially, current is original
        setAppState(AppState.DESIGN);
        // Add initial welcome message
        setChatHistory([{
          id: simpleId(),
          role: 'model',
          text: 'I’ve analyzed your room! Try clicking a style above to reimagine the space, or ask me to "Change the wall color to sage green".'
        }]);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateStyle = async (styleName: string, styleLabel: string) => {
    if (!originalImage || isLoading) return;

    setIsLoading(true);
    // Add a system message to chat to indicate action
    setChatHistory(prev => [...prev, {
      id: simpleId(),
      role: 'user',
      text: `Generate a ${styleLabel} version of this room.`
    }]);

    try {
      const newImageBase64 = await generateRoomStyle(originalImage, styleLabel);
      setCurrentImage(newImageBase64);
      
      const newGeneratedImage = {
        id: simpleId(),
        url: newImageBase64,
        styleName: styleLabel,
        prompt: `Style: ${styleLabel}`
      };
      
      setGeneratedStyles(prev => [...prev, newGeneratedImage]);

      setChatHistory(prev => [...prev, {
        id: simpleId(),
        role: 'model',
        text: `Here is the ${styleLabel} design. Use the slider to compare with your original room, or chat to refine details.`
      }]);
    } catch (error) {
      setChatHistory(prev => [...prev, {
        id: simpleId(),
        role: 'model',
        text: "Sorry, I encountered an error generating the style. Please try again."
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (text: string, isImageRequest: boolean) => {
    if (!currentImage || isLoading) return;

    const userMsgId = simpleId();
    setChatHistory(prev => [...prev, { id: userMsgId, role: 'user', text }]);
    setIsLoading(true);
    setGroundingChunks([]); // Clear previous shopping links

    try {
      if (isImageRequest) {
        // Use Image Editing Model
        const newImageBase64 = await editRoomImage(currentImage, text);
        setCurrentImage(newImageBase64);
        setChatHistory(prev => [...prev, {
          id: simpleId(),
          role: 'model',
          text: "I've updated the design based on your request. How does this look?",
          isImageGeneration: true
        }]);
      } else {
        // Use Chat Model
        const { text: responseText, groundingChunks: chunks } = await chatWithConsultant(
          chatHistory,
          text,
          currentImage
        );
        
        setGroundingChunks(chunks || []);
        
        setChatHistory(prev => [...prev, {
          id: simpleId(),
          role: 'model',
          text: responseText
        }]);
      }
    } catch (error) {
      setChatHistory(prev => [...prev, {
        id: simpleId(),
        role: 'model',
        text: "I had trouble processing that request. Please try again."
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const resetToOriginal = () => {
    if (originalImage) {
      setCurrentImage(originalImage);
      setChatHistory(prev => [...prev, {
        id: simpleId(),
        role: 'model',
        text: "I've reset the view to the original photo."
      }]);
    }
  };

  if (appState === AppState.UPLOAD) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black">
        <div className="max-w-xl w-full text-center space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-500/10 text-indigo-400 mb-4">
              <Sparkles className="w-8 h-8" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-200 via-white to-indigo-200 tracking-tight">
              Lumina Design AI
            </h1>
            <p className="text-lg text-slate-400 leading-relaxed">
              Transform your space instantly. Upload a photo of your room and let our AI interior consultant reimagine it in seconds.
            </p>
          </div>

          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
            <label className="relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-slate-700 rounded-2xl cursor-pointer bg-slate-900/50 hover:bg-slate-800/50 transition duration-300">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <Upload className="w-10 h-10 mb-4 text-slate-400 group-hover:text-indigo-400 transition" />
                <p className="mb-2 text-sm text-slate-300"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                <p className="text-xs text-slate-500">PNG, JPG up to 10MB</p>
              </div>
              <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
            </label>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      {/* Main Visual Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/50 backdrop-blur z-20">
          <div className="flex items-center gap-2 font-semibold text-lg tracking-tight">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            Lumina
          </div>
          <div className="flex items-center gap-4">
             <button 
              onClick={() => {
                setAppState(AppState.UPLOAD);
                setOriginalImage(null);
                setCurrentImage(null);
                setChatHistory([]);
              }}
              className="text-xs text-slate-400 hover:text-white transition"
            >
              Start Over
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 relative bg-black/20 p-4 md:p-8 flex flex-col gap-6 overflow-y-auto">
          
          {/* Quick Style Selector */}
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide shrink-0">
            {PRESET_STYLES.map((style) => (
              <button
                key={style.id}
                onClick={() => handleGenerateStyle(style.id, style.label)}
                disabled={isLoading}
                className="flex items-center gap-2 px-4 py-3 bg-slate-800/80 hover:bg-slate-700 rounded-xl border border-slate-700/50 hover:border-indigo-500/50 transition-all whitespace-nowrap group disabled:opacity-50"
              >
                <div className="w-2 h-2 rounded-full bg-indigo-500 group-hover:bg-indigo-400" />
                <span className="text-sm font-medium">{style.label}</span>
              </button>
            ))}
          </div>

          {/* Visualizer */}
          <div className="flex-1 min-h-[400px] bg-slate-900 rounded-2xl border border-slate-800 relative shadow-2xl overflow-hidden">
            {originalImage && currentImage ? (
              <>
                 <CompareSlider 
                  originalImage={originalImage} 
                  modifiedImage={currentImage} 
                  className="z-10"
                />
                
                {/* Reset Button Overlay */}
                {originalImage !== currentImage && (
                  <button 
                    onClick={resetToOriginal}
                    className="absolute top-4 right-1/2 translate-x-1/2 z-30 bg-black/60 text-white p-2 rounded-full hover:bg-black/80 backdrop-blur-md transition-colors"
                    title="Reset to Original"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
              </>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-slate-500">
                <ImageIcon className="w-12 h-12 opacity-20" />
              </div>
            )}
            
            {isLoading && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-40 flex flex-col items-center justify-center text-white">
                <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="animate-pulse font-medium">Reimagining your space...</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar Chat */}
      <div className="w-80 md:w-96 flex-shrink-0 z-30 shadow-2xl">
        <ChatInterface 
          chatHistory={chatHistory} 
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          groundingChunks={groundingChunks}
        />
      </div>
    </div>
  );
}
