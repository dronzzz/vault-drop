import { motion } from "framer-motion";
import { useProgressStore } from "@/store/useProgress";
import { Pause, Play } from "lucide-react";
import { useState } from "react";

interface UploadInfoProps {
  size: number;
  isPaused: boolean;
  onPause: () => void;
  onResume: () => void;
  label?: string; 
}

export function UploadInfo({ size,isPaused,onPause,onResume,label = "Upload",}: UploadInfoProps) {
  const { progressData } = useProgressStore();
  const [hovered, setHovered] = useState(false);

  function formatBytes(bytes: number) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }

  function formatETA(seconds: number) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  const handleToggle = () => {
    if (isPaused) {
      onResume();
    } else {
      onPause();
    }
  };

  return (
    <div className="mb-6">
      <h2 className="text-sm text-gray-400 mb-2">{label.toUpperCase()} STATUS</h2>

    
      <div className="flex items-center gap-3">
        
        <div className="flex-1 bg-purple-950 h-3 rounded-full overflow-hidden">
          <motion.div
            className={`${isPaused ? "bg-gray-500" : "bg-purple-500"} h-full`}
            initial={{ width: 0 }}
            animate={{ width: `${progressData.progress}%` }}
            transition={{
              duration: 0.4,
              ease: "easeOut",
            }}
          />
        </div>

        
        <div
          className="relative"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          <button
            onClick={handleToggle}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-purple-700 hover:bg-purple-600 text-white shadow-md transition-colors"
          >
            {isPaused ? <Play size={18} /> : <Pause size={18} />}
          </button>

          
          {hovered && (
            <div className="absolute right-12 top-1/2 -translate-y-1/2 bg-black text-white text-xs rounded-md px-2 py-1 whitespace-nowrap">
              {isPaused ? "Resume" : "Pause"}
            </div>
          )}
        </div>
      </div>

     
      <p className="text-purple-400 mt-2 text-sm">{progressData.progress}% Complete</p>
      <p className="text-xs text-gray-500 italic mt-1">
        {isPaused ? `${label} Paused` : `${label} in progress...`}
      </p>

     
      <div className="mt-4 text-xs text-gray-300 space-y-1">
        <p>
          {label}:{" "}
          <span className="text-white">
            {formatBytes(progressData.downloadedBytes)} / {formatBytes(size)}
          </span>
        </p>
        <p>
          Speed:{" "}
          <span className="text-white">
            {isPaused ? "0 KB/s" : `${formatBytes(progressData.speed)}/s`}
          </span>
        </p>
        <p>
          ETA: <span className="text-white">{isPaused ? "∞" : formatETA(progressData.eta)}</span>
        </p>
      </div>
    </div>
  );
}
