import React, { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { FileUploader } from './components/FileUploader';
import { extractTextFromFile } from './services/fileService';
import { analyzeTextAndCreatePrompts, generateImage } from './services/geminiService';
import { GeneratedImage, ProcessingState } from './types';
import { Loader2, Download, AlertCircle, Image as ImageIcon, Settings2, RefreshCw } from 'lucide-react';

const App: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [processingState, setProcessingState] = useState<ProcessingState>({ status: 'idle' });
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setGeneratedImages([]);
    setProcessingState({ status: 'idle' });
  };

  const processFileAndGenerate = useCallback(async () => {
    if (!file) return;

    try {
      // Step 1: Parsing
      setProcessingState({ status: 'parsing', message: 'Extrayendo texto del documento...' });
      const text = await extractTextFromFile(file);
      
      if (!text || text.length < 50) {
        throw new Error("No se pudo extraer suficiente texto del archivo.");
      }

      // Step 2: Analyzing & Prompting
      setProcessingState({ status: 'analyzing', message: 'Analizando contenido y diseñando conceptos...' });
      const prompts = await analyzeTextAndCreatePrompts(text);
      
      if (prompts.length === 0) {
        throw new Error("No se pudieron generar prompts a partir del texto.");
      }

      // Step 3: Generating Images
      setProcessingState({ status: 'generating', message: `Generando imágenes con Nano Banana...` });
      
      const imagePromises = prompts.map(async (prompt, index) => {
        try {
          const url = await generateImage(prompt);
          if (url) {
            return {
              id: `img-${Date.now()}-${index}`,
              url,
              prompt
            } as GeneratedImage;
          }
        } catch (e) {
          console.error(`Failed to generate image ${index + 1}`, e);
        }
        return null;
      });

      const results = await Promise.all(imagePromises);
      const successfulImages = results.filter((img): img is GeneratedImage => img !== null);

      if (successfulImages.length === 0) {
        throw new Error("Falló la generación de imágenes. Intenta de nuevo.");
      }

      setGeneratedImages(successfulImages);
      setProcessingState({ status: 'completed' });

    } catch (error: any) {
      console.error(error);
      setProcessingState({ 
        status: 'error', 
        message: error.message || 'Ocurrió un error inesperado.' 
      });
    }
  }, [file]);

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 font-sans text-stone-900">
      <Header />

      <main className="flex-grow container mx-auto px-4 py-8 max-w-5xl">
        
        <div className="space-y-8">
          
          {/* Configuration & Upload Section */}
          <section className="bg-white p-6 rounded-xl shadow-sm border border-stone-200">
            <h2 className="text-xl font-serif font-bold text-stone-800 mb-4 flex items-center">
              <Settings2 className="w-5 h-5 mr-2 text-stone-500" />
              Archivo y Procesamiento
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-1 space-y-4">
                <div>
                   <p className="text-sm text-stone-600">
                     <span className="font-semibold">Instrucciones:</span>
                     <br/>
                     Sube tu artículo (PDF o DOCX). La herramienta analizará el contenido para crear dos propuestas gráficas alineadas con la estética académica de El Colegio de México.
                   </p>
                   <p className="text-xs text-stone-500 mt-3 italic">
                     Modo Gratuito: Generación rápida optimizada.
                   </p>
                </div>
              </div>

              <div className="md:col-span-2">
                <FileUploader 
                  onFileSelect={handleFileSelect} 
                  disabled={['parsing', 'analyzing', 'generating'].includes(processingState.status)} 
                />
                
                {file && (
                   <div className="mt-4 flex items-center justify-between bg-stone-100 p-3 rounded text-sm">
                     <span className="font-medium text-stone-700 truncate">{file.name}</span>
                     <button
                       onClick={processFileAndGenerate}
                       disabled={['parsing', 'analyzing', 'generating'].includes(processingState.status)}
                       className={`
                         flex items-center px-4 py-2 rounded text-white font-medium transition-colors
                         ${['parsing', 'analyzing', 'generating'].includes(processingState.status)
                           ? 'bg-stone-400 cursor-not-allowed'
                           : 'bg-stone-800 hover:bg-stone-900'
                         }
                       `}
                     >
                       {['parsing', 'analyzing', 'generating'].includes(processingState.status) ? (
                         <>
                           <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                           Procesando...
                         </>
                       ) : (
                         <>
                           <ImageIcon className="w-4 h-4 mr-2" />
                           Generar Imágenes
                         </>
                       )}
                     </button>
                   </div>
                )}
              </div>
            </div>
          </section>

          {/* Status Messages */}
          {processingState.status !== 'idle' && processingState.status !== 'completed' && (
            <div className="text-center py-12">
              <Loader2 className="w-12 h-12 mx-auto text-stone-400 animate-spin mb-4" />
              <p className="text-stone-600 font-medium text-lg">{processingState.message}</p>
            </div>
          )}

          {processingState.status === 'error' && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded shadow-sm">
              <div className="flex">
                <AlertCircle className="w-5 h-5 text-red-600 mr-3" />
                <div>
                  <h3 className="text-red-800 font-semibold">Error</h3>
                  <p className="text-red-700">{processingState.message}</p>
                </div>
              </div>
            </div>
          )}

          {/* Results Section */}
          {processingState.status === 'completed' && generatedImages.length > 0 && (
            <section className="space-y-6 animate-fade-in">
              <div className="flex items-center justify-between border-b border-stone-200 pb-4">
                <h2 className="text-2xl font-serif font-bold text-stone-800">Resultados Generados</h2>
                <button 
                  onClick={processFileAndGenerate}
                  className="flex items-center text-sm text-stone-600 hover:text-stone-900"
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  Regenerar
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {generatedImages.map((img, idx) => (
                  <div key={img.id} className="bg-white p-4 rounded-xl shadow-lg border border-stone-100 flex flex-col">
                    <div className="aspect-square w-full bg-stone-100 rounded-lg overflow-hidden mb-4 relative group">
                      <img 
                        src={img.url} 
                        alt={`Generated illustration ${idx + 1}`} 
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <a 
                          href={img.url} 
                          download={`colmex-illustration-${idx+1}.png`}
                          className="bg-white text-stone-900 px-4 py-2 rounded-full font-medium shadow-lg flex items-center transform translate-y-2 group-hover:translate-y-0 transition-transform"
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Descargar PNG
                        </a>
                      </div>
                    </div>
                    
                    <div className="flex-grow">
                      <h4 className="font-serif font-bold text-lg text-stone-800 mb-2">Opción {idx + 1}</h4>
                      <div className="bg-stone-50 p-3 rounded text-xs text-stone-600 font-mono overflow-y-auto max-h-32 border border-stone-200">
                        <strong>Prompt:</strong> {img.prompt}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

        </div>
      </main>

      <footer className="bg-stone-100 py-6 border-t border-stone-200 mt-auto">
        <div className="container mx-auto px-4 text-center text-stone-500 text-sm">
          <p>© {new Date().getFullYear()} Herramienta Experimental de Ilustración Académica</p>
          <p className="mt-1 text-xs">Desarrollado con Gemini 2.5 Flash Image (Nano Banana)</p>
        </div>
      </footer>
    </div>
  );
};

export default App;