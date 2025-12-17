import React, { useState, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { FileUploader } from './components/FileUploader';
import { extractTextFromFile } from './services/fileService';
import { analyzeTextAndCreatePrompts, generateImage } from './services/geminiService';
import { GeneratedImage, ProcessingState } from './types';
import { Loader2, Download, AlertCircle, Image as ImageIcon, Settings2, RefreshCw, MessageSquare, X, Camera } from 'lucide-react';

const App: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [guideComments, setGuideComments] = useState<string>('');
  const [referenceImage, setReferenceImage] = useState<{ data: string, mimeType: string } | null>(null);
  const [processingState, setProcessingState] = useState<ProcessingState>({ status: 'idle' });
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  
  const refImageInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setGeneratedImages([]);
    setProcessingState({ status: 'idle' });
  };

  const handleReferenceImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setReferenceImage({
          data: base64String,
          mimeType: file.type
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeReferenceImage = () => {
    setReferenceImage(null);
    if (refImageInputRef.current) refImageInputRef.current.value = '';
  };

  const processFileAndGenerate = useCallback(async () => {
    if (!file) return;

    try {
      setProcessingState({ status: 'parsing', message: 'Extrayendo texto del documento...' });
      const text = await extractTextFromFile(file);
      
      if (!text || text.length < 50) {
        throw new Error("No se pudo extraer suficiente texto del archivo.");
      }

      setProcessingState({ status: 'analyzing', message: 'Diseñando conceptos visuales...' });
      const prompts = await analyzeTextAndCreatePrompts(text, guideComments);
      
      if (prompts.length === 0) {
        throw new Error("No se pudieron generar conceptos a partir del texto.");
      }

      setProcessingState({ status: 'generating', message: `Generando ilustraciones (diversificando estilos)...` });
      
      const imagePromises = prompts.map(async (prompt, index) => {
        try {
          const url = await generateImage(prompt, referenceImage || undefined);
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
  }, [file, guideComments, referenceImage]);

  const isProcessing = ['parsing', 'analyzing', 'generating'].includes(processingState.status);

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 font-sans text-stone-900">
      <Header />

      <main className="flex-grow container mx-auto px-4 py-8 max-w-5xl">
        <div className="space-y-8">
          
          <section className="bg-white p-6 rounded-xl shadow-sm border border-stone-200">
            <h2 className="text-xl font-serif font-bold text-stone-800 mb-6 flex items-center">
              <Settings2 className="w-5 h-5 mr-2 text-stone-500" />
              Configuración de la Ilustración
            </h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Left Column: Documentation */}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-2 flex items-center">
                    <ImageIcon className="w-4 h-4 mr-2" />
                    1. Artículo Principal (PDF/DOCX)
                  </label>
                  <FileUploader 
                    onFileSelect={handleFileSelect} 
                    disabled={isProcessing} 
                  />
                  {file && (
                    <div className="mt-2 text-xs font-medium text-emerald-600 flex items-center">
                      ✓ Archivo cargado: {file.name}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-2 flex items-center">
                    <Camera className="w-4 h-4 mr-2" />
                    2. Imagen de Referencia (Opcional)
                  </label>
                  {!referenceImage ? (
                    <div 
                      onClick={() => !isProcessing && refImageInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:bg-stone-50 transition-colors ${isProcessing ? 'opacity-50' : ''}`}
                    >
                      <span className="text-xs text-stone-500">Haz clic para usar una imagen como base</span>
                      <input 
                        type="file" 
                        ref={refImageInputRef}
                        className="hidden" 
                        accept="image/*"
                        onChange={handleReferenceImageUpload}
                        disabled={isProcessing}
                      />
                    </div>
                  ) : (
                    <div className="relative inline-block group">
                      <img 
                        src={`data:${referenceImage.mimeType};base64,${referenceImage.data}`} 
                        alt="Reference" 
                        className="h-24 w-24 object-cover rounded-lg border border-stone-200"
                      />
                      <button 
                        onClick={removeReferenceImage}
                        className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full shadow-md hover:bg-red-600 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Guidance */}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-2 flex items-center">
                    <MessageSquare className="w-4 h-4 mr-2" />
                    3. Comentarios Guía
                  </label>
                  <textarea
                    value={guideComments}
                    onChange={(e) => setGuideComments(e.target.value)}
                    placeholder="Ej: 'Usa una paleta de colores ocre', 'Incluye elementos de arquitectura brutalista', 'Estilo minimalista'..."
                    disabled={isProcessing}
                    className="w-full h-40 rounded-lg border-stone-300 shadow-sm focus:ring-stone-500 focus:border-stone-500 text-sm p-4 bg-stone-50 resize-none border"
                  />
                  <p className="text-[10px] text-stone-400 mt-2 uppercase tracking-wider font-bold">
                    Nota: No se generarán rostros visibles. Se priorizará el contexto mexicano.
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    onClick={processFileAndGenerate}
                    disabled={!file || isProcessing}
                    className={`
                      w-full flex items-center justify-center px-6 py-3 rounded-lg text-white font-bold transition-all shadow-md
                      ${!file || isProcessing
                        ? 'bg-stone-300 cursor-not-allowed shadow-none'
                        : 'bg-stone-900 hover:bg-stone-800 active:scale-95'
                      }
                    `}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                        {processingState.message}
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-5 h-5 mr-3" />
                        Generar Ilustraciones
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {processingState.status === 'error' && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded shadow-sm animate-shake">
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
                <h2 className="text-2xl font-serif font-bold text-stone-800">Resultados</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {generatedImages.map((img, idx) => (
                  <div key={img.id} className="bg-white p-4 rounded-xl shadow-lg border border-stone-100 flex flex-col group hover:shadow-xl transition-shadow">
                    <div className="aspect-square w-full bg-stone-100 rounded-lg overflow-hidden mb-4 relative">
                      <img 
                        src={img.url} 
                        alt={`Generated illustration ${idx + 1}`} 
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-stone-900 bg-opacity-0 group-hover:bg-opacity-40 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <a 
                          href={img.url} 
                          download={`colmex-${idx+1}.png`}
                          className="bg-white text-stone-900 px-6 py-3 rounded-full font-bold shadow-xl flex items-center transform translate-y-4 group-hover:translate-y-0 transition-transform"
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Descargar PNG
                        </a>
                      </div>
                    </div>
                    
                    <div className="flex-grow">
                      <h4 className="font-serif font-bold text-lg text-stone-800 mb-2">Propuesta Académica {idx + 1}</h4>
                      <div className="bg-stone-50 p-4 rounded-lg text-xs text-stone-500 border border-stone-100 italic">
                        "{img.prompt.substring(0, 150)}..."
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

        </div>
      </main>

      <footer className="bg-stone-100 py-8 border-t border-stone-200 mt-auto">
        <div className="container mx-auto px-4 text-center">
          <p className="text-stone-500 text-sm font-medium">© {new Date().getFullYear()} El Colegio de México | Herramienta de Ilustración</p>
          <div className="flex justify-center gap-4 mt-2">
            <span className="text-[10px] text-stone-400 font-mono">MODEL: NANO BANANA</span>
            <span className="text-[10px] text-stone-400 font-mono">CONTEXT: MX</span>
            <span className="text-[10px] text-stone-400 font-mono">PRIVACY: NO FACES</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
