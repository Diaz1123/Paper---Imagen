import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="bg-stone-900 text-white py-6 shadow-md">
      <div className="container mx-auto px-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-serif">Colmex Academic Illustrator</h1>
          <p className="text-stone-400 text-sm mt-1">Generador de miniaturas académicas con perspectiva latinoamericana</p>
        </div>
        <div className="hidden md:block">
          <span className="bg-stone-800 text-stone-300 px-3 py-1 rounded text-xs font-mono">Gemini 2.5 Flash Image</span>
        </div>
      </div>
    </header>
  );
};