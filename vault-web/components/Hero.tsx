"use client"
import { AnimatePresence , motion } from "framer-motion";
import { ReactNode, useState } from "react";

interface HeroProps {
    children :ReactNode;
    onFileDrop? : (file:File) => void;
    enableDragDrop : boolean
}
export default function Hero({ children,onFileDrop , enableDragDrop = false}:HeroProps) {
    const [isDragging, setIsDragging] = useState(false)
    const handleDragEnter = (e:React.DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        setIsDragging(true)
      }

    const handleDragOver = (e:React.DragEvent<HTMLDivElement>) => {
        if(!enableDragDrop) return;
        e.preventDefault();
    
      }
      const handleDragLeave = (e:React.DragEvent<HTMLDivElement>) => {
        if(!enableDragDrop) return;
        e.preventDefault()
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsDragging(false);
        }
        setIsDragging(false)
      }
    
      const handleDrop = (e:React.DragEvent<HTMLDivElement>) => {
        if(!enableDragDrop) return;
        e.preventDefault()
        setIsDragging(false);
        const file = e.dataTransfer.files[0]
        if(file && onFileDrop){

            onFileDrop(file)
        }

      }
    
    
     

    return (
        <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center relative overflow-hidden"
          onDragEnter={handleDragEnter}
        >

            <div className="absolute inset-0 bg-gradient-to-b from-black    via-purple-900/30 to-black animate-pulse"></div>


            <div className="absolute w-[400px] h-[400px] rounded-full bg-gradient-radial from-purple-700 via-black to-black shadow-2xl"
            >
                <div className="absolute inset-0 blur-3xl bg-purple-500/20 rounded-full animate-ping"></div>
            </div>


            {/* Upload */}
            <div className="relative z-10 flex flex-col items-center space-y-6">
                <h1 className="text-4xl font-bold">VaultDrop — Where Files Go to Fade</h1>
            {children}
              

            </div>

            {/* drag uplaod */}
                {enableDragDrop &&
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
}
        </div>

    );
}
