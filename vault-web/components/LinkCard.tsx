import { useState } from "react";
import { toast } from "sonner";



export default function LinkCard({shareLink,monitorLink}:{shareLink:string,monitorLink:string}){
    const [reveal,setReveal] = useState(false)

        const copyLinkToClipboard = async (linkToCopy :string) => {
      try {
        await navigator.clipboard.writeText(linkToCopy);
        
        toast("Link copied to clipboard!");
      } catch (err) {
        console.error("Failed to copy link:", err);
        toast.error("Failed to copy link:");

        
      }
    };
    return <div>
        <div className="mb-6">
                <h2 className="text-sm text-gray-400 mb-2">SHARE</h2>
                <div className="bg-[#0F0B24] border-purple-500/30 border-1 rounded-xl flex items-stretch gap-2 text-gray-300 overflow-hidden">
                    
                    <span className="flex-1 text-sm break-all p-3">{shareLink} </span>
                    <button className="flex bg-purple-600 hover:bg-purple-700 p-3  rounded-r-xl items-center" onClick={()=>copyLinkToClipboard(shareLink)} > COPY LINK</button>
                </div>
            </div>
            <div className="mb-6">
                <h2 className="text-sm text-gray-400 mb-2">MONITOR</h2>
                <div className="bg-[#000000] border-purple-500/30 border-1 rounded-xl  flex items-stretch  gap-2 text-gray-300 overflow-hidden">
                   
                    <span className={`flex-1 text-sm  break-all p-3 ${reveal ? ""  : 'blur-md'} `}>{monitorLink} </span>
                    <button className="flex  bg-purple-600 hover:bg-purple-700  p-3  rounded-r-xl  items-center" onClick={()=>{
                        setReveal(true)
                        copyLinkToClipboard(monitorLink)
                    }} > EXTRACT LINK</button>
                </div>
            </div>

    </div>
}