import React from 'react';
import { Key } from 'lucide-react';

interface ApiKeySelectorProps {
  onKeySelected: () => void;
}

export const ApiKeySelector: React.FC<ApiKeySelectorProps> = ({ onKeySelected }) => {
  const handleSelectKey = async () => {
    try {
      await window.aistudio.openSelectKey();
      // Assume success if no error thrown, user flow continues
      // Re-verify immediately just in case
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (hasKey) {
        onKeySelected();
      } else {
        // Even if false, we might want to try to reload or just trigger callback 
        // because of the race condition note in instructions.
        onKeySelected();
      }
    } catch (error) {
      console.error("API Key selection failed or cancelled", error);
    }
  };

  return (
    <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded shadow-sm mb-6">
      <div className="flex items-start">
        <Key className="w-5 h-5 text-amber-600 mt-0.5 mr-3" />
        <div>
          <h3 className="font-semibold text-amber-800">Se requiere llave de API</h3>
          <p className="text-sm text-amber-700 mt-1 mb-3">
            Para generar imágenes de alta calidad con Gemini 3 Pro, necesitas seleccionar una llave de API asociada a un proyecto de pago.
          </p>
          <div className="flex gap-4 items-center">
            <button
              onClick={handleSelectKey}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium rounded transition-colors shadow-sm"
            >
              Seleccionar API Key
            </button>
            <a 
              href="https://ai.google.dev/gemini-api/docs/billing" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-xs text-amber-800 underline hover:text-amber-900"
            >
              Información sobre facturación
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
