// import react from "react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import LinkCard from "./LinkCard";


export function UploadInfo({ progress }: { progress: number }) {
  const [showLink, setShowLink] = useState(false);

  useEffect(() => {
    console.log(progress)
    if (progress === 100) {
      setShowLink(true)
    }

  }, [progress])
  return <>
    {
      showLink ?
        <LinkCard />
        :
        (
          <div className="mb-6">
            <div className="mb-4">
              <h2 className="text-sm text-gray-400 mb-2">WORMHOLE STABILIZATION</h2>
              <div className="w-full bg-purple-950 h-3 rounded-full overflow-hidden">
                <motion.div
                  className="bg-purple-500 h-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{
                    duration: 0.4,
                    ease: "easeOut"
                  }}
                />
              </div>
              <p className="text-purple-400 mt-2 text-sm">{progress}% Complete</p>
              <p className="text-xs text-gray-500 italic mt-1">Encrypting Data...</p>
            </div>

          </div>
        )
    }




  </>
}


