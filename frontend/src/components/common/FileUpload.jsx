import React, { useState, useRef } from 'react';
import { uploadFile } from '../../api/fileApi';
import { Upload, FileCheck, AlertCircle, Loader2, X } from 'lucide-react';

export default function FileUpload({ onUploadSuccess, label = "Upload Document or Certificate", accept = ".pdf,.png,.jpg,.jpeg,.webp", maxSizeMB = 20 }) {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadedFile, setUploadedFile] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = async (file) => {
    if (!file) return;

    setError(null);
    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`File size exceeds maximum allowed ${maxSizeMB} MB limit.`);
      return;
    }

    const ext = file.name.split('.').pop().toLowerCase();
    const allowed = ['pdf', 'png', 'jpg', 'jpeg', 'webp'];
    if (!allowed.includes(ext)) {
      setError(`Invalid file type. Allowed: PDF, PNG, JPG, JPEG, WEBP.`);
      return;
    }

    setUploading(true);

    try {
      const uploadedData = await uploadFile(file);

      setUploadedFile(uploadedData);
      if (onUploadSuccess) {
        onUploadSuccess(uploadedData);
      }
    } catch (err) {
      setError(err.message || 'Upload failed. Please verify file format and size.');
    } finally {
      setUploading(false);
    }
  };

  const clearFile = (e) => {
    e.stopPropagation();
    setUploadedFile(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (onUploadSuccess) onUploadSuccess(null);
  };

  return (
    <div className="w-full">
      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
        {label}
      </label>

      {uploadedFile ? (
        <div className="flex items-center justify-between p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
          <div className="flex items-center space-x-2.5 truncate">
            <FileCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <div className="truncate">
              <span className="font-semibold">{uploadedFile.fileName}</span>
              <span className="text-emerald-600 block text-[11px]">
                {(uploadedFile.fileSize / 1024).toFixed(1)} KB • Ready
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={clearFile}
            className="p-1 hover:bg-emerald-100 rounded-lg text-emerald-700 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files?.[0]) handleFileSelect(e.dataTransfer.files[0]);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition ${
            dragOver ? 'border-teal-500 bg-teal-50/50' : 'border-slate-200 hover:border-slate-300 bg-slate-50/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) handleFileSelect(e.target.files[0]);
              e.target.value = '';
            }}
          />

          {uploading ? (
            <div className="flex flex-col items-center justify-center py-2 space-y-2 text-teal-700">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-xs font-medium">Uploading secure file...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-2 space-y-1.5 text-slate-500">
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 mb-1">
                <Upload className="w-4 h-4" />
              </div>
              <p className="text-xs font-semibold text-slate-700">
                Click to upload or drag &amp; drop
              </p>
              <p className="text-[11px] text-slate-500">
                PDF, PNG, JPG, WEBP (Max {maxSizeMB} MB)
              </p>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mt-2 flex items-center space-x-1.5 text-xs text-rose-600 bg-rose-50 p-2 rounded-lg border border-rose-200">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
