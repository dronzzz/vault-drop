"use client"
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { UploadCard } from "./UploadCard";


export default function Landing() {
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false)

  const handleDragEnter = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }
  const handleDragOver = (e) => {
    e.preventDefault();

  }
  const handleDragLeave = (e) => {
    e.preventDefault()
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragging(false);
    }
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false);
    setFile(e.dataTransfer.files[0])
  }


  const handleFileUpload = (e) => {
    const uploadedFile = e.target.files[0];
    if (uploadedFile) {
      setFile(uploadedFile);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center relative overflow-hidden"
      onDragEnter={handleDragEnter}
    >

      <div className="absolute inset-0 bg-gradient-to-b from-black via-purple-900/30 to-black animate-pulse"></div>


      <motion.div className="absolute w-[400px] h-[400px] rounded-full bg-gradient-radial from-purple-700 via-black to-black shadow-2xl"
      >
        <div className="absolute inset-0 blur-3xl bg-purple-500/20 rounded-full animate-ping"></div>
      </motion.div>

      {/* Upload */}
      <div className="relative z-10 flex flex-col items-center space-y-6"

      >
        <h1 className="text-4xl font-bold">VaultDrop — Where Files Go to Fade</h1>
        {!file && (
          <label className="cursor-pointer">
            <input type="file" className="hidden" onChange={handleFileUpload} />
            <div className="p-6 border border-purple-400/50 rounded-xl hover:bg-purple-900/20 transition">
              Drag & Drop or Click to Upload
            </div>
          </label>


        )}
        {file && (
          <UploadCard file={file} />
        )}
      </div>

      {/* drag uplaod */}
      <AnimatePresence>
        {isDragging &&


          (<motion.div
            className="absolute w-3/4 h-3/4  z-50 flex items-center justify-center bg-purple-500/10 backdrop-blur-md pointer-events-none"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{
              type: 'spring',
              stiffness: 100,
              damping: 20,
              duration: 0.5,
            }}

            onDrop={handleDrop}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
          >
            <div className="w-full h-full border-3 border-dashed border-purple-400 rounded-3xl pointer-events-auto">
              <p className="w-full h-full flex items-center justify-center text-xl text-purple-200">Drop your file here ✨</p>
            </div>


          </motion.div>)
        }
      </AnimatePresence>
    </div>
  );
}
