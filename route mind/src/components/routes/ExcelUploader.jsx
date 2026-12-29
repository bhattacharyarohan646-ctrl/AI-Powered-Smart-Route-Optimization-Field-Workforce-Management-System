import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileSpreadsheet, Download, CheckCircle2, AlertCircle, RefreshCw, X } from 'lucide-react';
import Button from '../ui/Button';
import { parseDeliveryExcel, downloadSampleExcel } from '../../services/excel/excelService';

/**
 * Enterprise Excel Uploader for Delivery Manifests.
 * Supports drag & drop, file validation, parsing state, and sample template download.
 */
export default function ExcelUploader({ onParsed, onError, className = '' }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [parsedFile, setParsedFile] = useState(null);
  const fileInputRef = useRef(null);

  const processFile = async (file) => {
    if (!file) return;
    setIsLoading(true);

    try {
      const result = await parseDeliveryExcel(file);
      setParsedFile({
        name: file.name,
        size: `${(file.size / 1024).toFixed(1)} KB`,
        totalRows: result.totalRows,
        validCount: result.validRows.length,
        invalidCount: result.invalidRows.length,
      });
      onParsed?.(result);
    } catch (err) {
      onError?.(err.message || 'Failed to read Excel file.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setParsedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onParsed?.(null);
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Upload Zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !isLoading && fileInputRef.current?.click()}
        className={`relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
          isDragging
            ? 'border-primary bg-primary/5 scale-[1.01]'
            : parsedFile
            ? 'border-success/40 bg-success/5'
            : 'border-slate-300 hover:border-primary/50 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFileChange}
          className="hidden"
        />

        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3"
            >
              <RefreshCw className="animate-spin text-primary" size={40} />
              <p className="font-display font-semibold text-slate-800 dark:text-white">
                Parsing Delivery Excel Manifest…
              </p>
              <p className="text-xs text-slate-400">Validating columns, addresses, and coordinates</p>
            </motion.div>
          ) : parsedFile ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-success/10 text-success">
                <CheckCircle2 size={32} />
              </div>
              <div>
                <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {parsedFile.name}
                </h4>
                <p className="mt-0.5 text-xs text-slate-500">
                  {parsedFile.size} · {parsedFile.totalRows} Delivery Locations Detected
                </p>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                >
                  Change File
                </Button>
                <Button size="sm" variant="ghost" onClick={handleClear} className="text-danger">
                  <X size={14} className="mr-1" /> Remove
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-glow">
                <FileSpreadsheet size={28} />
              </div>
              <div>
                <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Upload Delivery Locations Manifest
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Drag & drop your Excel file here, or click to browse
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
                <span className="rounded bg-slate-100 px-2 py-0.5 dark:bg-white/10">.xlsx</span>
                <span className="rounded bg-slate-100 px-2 py-0.5 dark:bg-white/10">.xls</span>
                <span className="rounded bg-slate-100 px-2 py-0.5 dark:bg-white/10">.csv</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Template Download Utility */}
      <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-white/5">
        <div className="flex items-center gap-2">
          <FileSpreadsheet size={16} className="text-primary" />
          <span className="text-xs text-slate-600 dark:text-slate-300">
            Need a pre-formatted Excel template?
          </span>
        </div>
        <button
          type="button"
          onClick={downloadSampleExcel}
          className="flex items-center gap-1.5 text-xs font-semibold text-primary transition-colors hover:underline"
        >
          <Download size={13} />
          Download Sample Template (.xlsx)
        </button>
      </div>
    </div>
  );
}
