import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { inventoryApi } from '../../api/inventory';
import { Button } from '../ui/Button';
import { AlertBanner } from '../ui/AlertBanner';

interface CSVUploaderProps {
  customerId: string;
  onSuccess?: (rowCount: number) => void;
}

type Phase = 'idle' | 'uploading' | 'uploaded' | 'processing' | 'done' | 'error';

export function CSVUploader({ customerId, onSuccess }: CSVUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [message, setMessage] = useState('');
  const [rowCount, setRowCount] = useState(0);
  const [processResult, setProcessResult] = useState<{ processed: number; failed: number } | null>(null);

  const onDrop = useCallback((accepted: File[]) => {
    if (accepted[0]) {
      setFile(accepted[0]);
      setPhase('idle');
      setMessage('');
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  const handleUpload = async () => {
    if (!file) return;
    setPhase('uploading');
    try {
      const result = await inventoryApi.upload(customerId, file);
      setRowCount(result.rows);
      setPhase('uploaded');
      setMessage(`${result.rows} rows uploaded to staging. Click 'Process Inventory' to apply.`);
    } catch (err: unknown) {
      setPhase('error');
      setMessage((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Upload failed');
    }
  };

  const handleProcess = async () => {
    setPhase('processing');
    try {
      const result = await inventoryApi.process(customerId);
      setProcessResult(result);
      setPhase('done');
      setMessage(`Done: ${result.processed} records processed, ${result.failed} failed.`);
      onSuccess?.(result.processed);
    } catch (err: unknown) {
      setPhase('error');
      setMessage((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Processing failed');
    }
  };

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors
          ${isDragActive ? 'border-ara-action bg-blue-50' : 'border-gray-300 hover:border-ara-action'}
        `}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-2">
          <svg className="h-10 w-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          {file ? (
            <p className="text-sm font-medium text-ara-primary">{file.name} ({(file.size / 1024).toFixed(1)} KB)</p>
          ) : (
            <>
              <p className="text-sm font-medium text-gray-600">Drop inventory CSV here, or click to browse</p>
              <p className="text-xs text-gray-400">Required columns: external_sku_code, location_name, quantity</p>
              <p className="text-xs text-gray-400">Max 10 MB</p>
            </>
          )}
        </div>
      </div>

      {message && (
        <AlertBanner type={phase === 'error' ? 'danger' : phase === 'done' ? 'success' : 'info'} dismissible={false}>
          {message}
          {phase === 'done' && processResult && processResult.failed > 0 && (
            <p className="mt-1 text-xs">Some rows failed — check integration logs for details.</p>
          )}
        </AlertBanner>
      )}

      <div className="flex gap-3">
        <Button
          onClick={handleUpload}
          disabled={!file || phase === 'uploading' || phase === 'processing'}
          loading={phase === 'uploading'}
          variant="secondary"
        >
          Upload CSV
        </Button>
        <Button
          onClick={handleProcess}
          disabled={phase !== 'uploaded' || rowCount === 0}
          loading={phase === 'processing'}
        >
          Process Inventory ({rowCount > 0 ? `${rowCount} rows` : 'upload first'})
        </Button>
      </div>

      <div className="text-xs text-gray-500">
        <p className="font-medium mb-1">CSV format guide:</p>
        <code className="block bg-gray-50 p-2 rounded text-xs">
          external_sku_code,external_sku_name,location_name,quantity,creation_time
        </code>
      </div>
    </div>
  );
}
