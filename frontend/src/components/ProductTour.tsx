"use client";

import { useState, useEffect } from "react";
import { X, ChevronRight, Check } from "lucide-react";

const STEPS = [
  {
    title: "Welcome to TradePilot! 🚀",
    content: "We're excited to have you on board. TradePilot is your all-in-one command center for managing your eCommerce business. Let's take a quick tour.",
    image: "👋"
  },
  {
    title: "AI-Powered Insights",
    content: "Connect your Groq API key in Settings to unlock TradePilot AI. You'll get daily actionable insights on your sales, fast-growing products, and smart recommendations.",
    image: "✨"
  },
  {
    title: "Sandbox Mode",
    content: "Need to test your integration without affecting live data? Toggle 'Sandbox Mode' in Settings. Test orders and customers are isolated and can be wiped anytime.",
    image: "🧪"
  },
  {
    title: "Product Variants",
    content: "Easily manage products with multiple sizes, colors, and prices. Just add variants when creating or editing a product in your Catalog.",
    image: "👕"
  },
  {
    title: "You're Ready!",
    content: "That's the quick tour. You can always replay this from the Settings page. Happy selling!",
    image: "🎉"
  }
];

export default function ProductTour({ forceShow = false, onClose = () => {} }) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const hasSeen = localStorage.getItem("tradePilot_tour_seen");
      if (!hasSeen || forceShow) {
        // eslint-disable-next-line react-hooks/exhaustive-deps
        setIsOpen(true);
        setCurrentStep(0);
      }
    }
  }, [forceShow]);

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleClose();
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("tradePilot_tour_seen", "true");
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="relative h-32 bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center text-5xl">
          {STEPS[currentStep].image}
          <button 
            onClick={handleClose}
            className="absolute top-4 right-4 p-1.5 bg-black/10 hover:bg-black/20 rounded-full text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        
        <div className="p-6">
          <div className="flex gap-1 mb-4 justify-center">
            {STEPS.map((_, i) => (
              <div 
                key={i} 
                className={`h-1.5 rounded-full transition-all duration-300 ${i === currentStep ? 'w-6 bg-indigo-600' : i < currentStep ? 'w-2 bg-indigo-300' : 'w-2 bg-slate-200'}`}
              />
            ))}
          </div>
          
          <h3 className="text-xl font-bold text-slate-900 mb-2 text-center">
            {STEPS[currentStep].title}
          </h3>
          <p className="text-slate-600 text-center text-sm leading-relaxed mb-8 min-h-[4.5rem]">
            {STEPS[currentStep].content}
          </p>
          
          <div className="flex justify-between items-center">
            <button 
              onClick={handleClose}
              className="text-sm font-medium text-slate-500 hover:text-slate-700 px-4 py-2"
            >
              Skip Tour
            </button>
            <button 
              onClick={handleNext}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-medium transition-colors flex items-center gap-2 shadow-sm shadow-indigo-600/20"
            >
              {currentStep === STEPS.length - 1 ? (
                <>Get Started <Check className="w-4 h-4" /></>
              ) : (
                <>Next <ChevronRight className="w-4 h-4" /></>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
