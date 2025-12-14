import React from 'react';
import { Upload } from 'lucide-react';

interface FileUploaderProps {
  onFileSelect: (file: File) => void;
  disabled: boolean;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ onFileSelect, disabled }) => {
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      onFileSelect(event.target.files[0]);
    }
  };

  return (
    <div className="w-full">
      <label 
        className={`
          flex flex-col items-center justify-center w-full h-64 
          border-2 border-dashed rounded-lg cursor-pointer 
          transition-colors duration-200
          ${disabled 
            ? 'bg-gray-100 border-gray-300 cursor-not-allowed' 
            : 'bg-white border-stone-300 hover:bg-stone-50 hover:border-stone-500'
          }
        `}
      >
        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
          <Upload className={`w-10 h-10 mb-3 ${disabled ? 'text-gray-400' : 'text-stone-500'}`} />
          <p className={`mb-2 text-sm ${disabled ? 'text-gray-400' : 'text-stone-600'}`}>
            <span className="font-semibold">Haz clic para subir</span> o arrastra y suelta
          </p>
          <p className={`text-xs ${disabled ? 'text-gray-400' : 'text-stone-500'}`}>
            PDF o DOCX (Máx. 10MB)
          </p>
        </div>
        <input 
          id="dropzone-file" 
          type="file" 
          className="hidden" 
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={handleFileChange}
          disabled={disabled}
        />
      </label>
    </div>
  );
};
