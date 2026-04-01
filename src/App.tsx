import { useState, useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { 
  Scan, 
  Truck, 
  MapPin, 
  Download, 
  Trash2, 
  AlertCircle, 
  CheckCircle2,
  History,
  Camera
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ScannedItem } from './types';

export default function App() {
  const [lane, setLane] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scannedItems, setScannedItems] = useState<ScannedItem[]>(() => {
    const saved = localStorage.getItem('scanned_items');
    return saved ? JSON.parse(saved) : [];
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    localStorage.setItem('scanned_items', JSON.stringify(scannedItems));
  }, [scannedItems]);

  useEffect(() => {
    if (isScanning) {
      const scanner = new Html5QrcodeScanner(
        "reader",
        { fps: 10, qrbox: { width: 250, height: 250 } },
        /* verbose= */ false
      );
      
      scanner.render(onScanSuccess, onScanFailure);
      scannerRef.current = scanner;
    } else {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(err => console.error("Failed to clear scanner", err));
        scannerRef.current = null;
      }
    }

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(err => console.error("Failed to clear scanner in cleanup", err));
      }
    };
  }, [isScanning]);

  const onScanSuccess = (decodedText: string) => {
    // Check for duplicates
    const isDuplicate = scannedItems.some(item => item.barcode === decodedText);
    
    if (isDuplicate) {
      setError(`Duplicate Scan: ${decodedText} already exists!`);
      // Vibrate if supported
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      
      setTimeout(() => setError(null), 3000);
      return;
    }

    const newItem: ScannedItem = {
      id: crypto.randomUUID(),
      barcode: decodedText,
      lane: lane,
      vehicleNo: vehicleNo,
      timestamp: new Date().toISOString(),
    };

    setScannedItems(prev => [newItem, ...prev]);
    setSuccess(`Scanned: ${decodedText}`);
    if (navigator.vibrate) navigator.vibrate(100);
    
    setTimeout(() => setSuccess(null), 2000);
  };

  const onScanFailure = (error: any) => {
    // Silently ignore scan failures (common when no QR/barcode is in view)
  };

  const startScanning = () => {
    if (!lane || !vehicleNo) {
      setError('Please enter Lane and Vehicle Number first.');
      setTimeout(() => setError(null), 3000);
      return;
    }
    setIsScanning(true);
  };

  const stopScanning = () => {
    setIsScanning(false);
  };

  const exportToExcel = () => {
    if (scannedItems.length === 0) return;

    const dataToExport = scannedItems.map(item => ({
      'Barcode': item.barcode,
      'Lane': item.lane,
      'Vehicle No': item.vehicleNo,
      'Date': format(new Date(item.timestamp), 'yyyy-MM-dd'),
      'Time': format(new Date(item.timestamp), 'HH:mm:ss'),
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Scanned Data");
    
    const fileName = `Scans_${lane}_${vehicleNo}_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  const clearHistory = () => {
    if (window.confirm('Are you sure you want to clear all scanned data?')) {
      setScannedItems([]);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-orange-100">
      {/* Header */}
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-orange-500 p-2 rounded-lg text-white">
              <Scan size={24} />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Scanner Pro</h1>
          </div>
          {scannedItems.length > 0 && (
            <button 
              onClick={exportToExcel}
              className="flex items-center gap-2 bg-zinc-900 text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-zinc-800 transition-colors shadow-sm"
            >
              <Download size={16} />
              Export Excel
            </button>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-8 pb-24">
        {/* Input Section */}
        <section className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
                <MapPin size={14} />
                Lane Name / ID
              </label>
              <input 
                type="text"
                value={lane}
                onChange={(e) => setLane(e.target.value)}
                placeholder="Enter Lane"
                disabled={isScanning}
                className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
                <Truck size={14} />
                Vehicle Number
              </label>
              <input 
                type="text"
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value)}
                placeholder="Enter Vehicle No"
                disabled={isScanning}
                className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
              />
            </div>
          </div>

          <div className="flex flex-col items-center gap-4 pt-4">
            {!isScanning ? (
              <button 
                onClick={startScanning}
                className="w-full md:w-auto bg-orange-500 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-orange-600 transition-all shadow-lg shadow-orange-200 flex items-center justify-center gap-3 active:scale-95"
              >
                <Camera size={24} />
                Start Scanning
              </button>
            ) : (
              <button 
                onClick={stopScanning}
                className="w-full md:w-auto bg-zinc-900 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-zinc-800 transition-all shadow-lg flex items-center justify-center gap-3 active:scale-95"
              >
                <Scan size={24} className="animate-pulse" />
                Stop Scanning
              </button>
            )}
          </div>
        </section>

        {/* Scanner View */}
        <AnimatePresence mode="wait">
          {isScanning && (
            <motion.section 
              key="scanner-section"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-black rounded-2xl overflow-hidden aspect-square md:aspect-video max-w-2xl mx-auto shadow-2xl border-4 border-white"
            >
              <div id="reader" className="w-full h-full"></div>
              <div className="absolute top-4 left-4 bg-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold animate-pulse z-20">
                LIVE SCANNING
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Feedback Messages */}
        <div className="fixed bottom-12 left-0 right-0 px-4 pointer-events-none z-50 flex flex-col items-center gap-2">
          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-red-600 text-white px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3 pointer-events-auto max-w-md w-full"
              >
                <AlertCircle size={24} />
                <span className="font-bold">{error}</span>
              </motion.div>
            )}
            {success && (
              <motion.div 
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-green-600 text-white px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3 pointer-events-auto max-w-md w-full"
              >
                <CheckCircle2 size={24} />
                <span className="font-bold">{success}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Scanned List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <History size={20} />
              Recent Scans ({scannedItems.length})
            </h2>
            {scannedItems.length > 0 && (
              <button 
                onClick={clearHistory}
                className="text-zinc-400 hover:text-red-500 transition-colors flex items-center gap-1 text-sm font-medium"
              >
                <Trash2 size={14} />
                Clear All
              </button>
            )}
          </div>

          <div className="space-y-3">
            {scannedItems.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-zinc-300 text-zinc-400">
                <Scan size={48} className="mx-auto mb-4 opacity-20" />
                <p>No items scanned yet.</p>
              </div>
            ) : (
              scannedItems.map((item, index) => (
                <motion.div 
                  key={item.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white p-4 rounded-xl border border-zinc-200 shadow-sm flex items-center justify-between group hover:border-orange-200 transition-colors"
                >
                  <div className="space-y-1">
                    <p className="font-mono font-bold text-lg tracking-tight">{item.barcode}</p>
                    <div className="flex items-center gap-3 text-xs text-zinc-500 font-medium">
                      <span className="flex items-center gap-1">
                        <MapPin size={12} /> {item.lane}
                      </span>
                      <span className="flex items-center gap-1">
                        <Truck size={12} /> {item.vehicleNo}
                      </span>
                      <span>{format(new Date(item.timestamp), 'HH:mm:ss')}</span>
                    </div>
                  </div>
                  <div className="bg-zinc-50 p-2 rounded-lg text-zinc-400 group-hover:bg-orange-50 group-hover:text-orange-500 transition-colors">
                    <CheckCircle2 size={20} />
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* Footer Info */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-zinc-200 py-3 px-4 text-center text-[10px] text-zinc-400 uppercase tracking-widest font-bold">
        Barcode Scanning System • Enterprise Edition
      </footer>
    </div>
  );
}
