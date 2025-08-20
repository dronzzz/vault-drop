"use client";
import React, { useState } from "react";
import { UploadInfo } from "./UploadInfo";
import axios from "axios";

const Backend_url = process.env.NEXT_PUBLIC_BACKEND_URL

export function UploadCard({ file }: { file: File }) {
    const [expiry, setExpiry] = useState("24 Hours");
    const [maxDownloads, setMaxDownloads] = useState<Number>();
    const [uploading, setUploading] = useState(false);
const [progress, setProgress] = useState(0); 


    const handleUpload = async () => {
        if (!file) return;

         try {

        const res = await fetch(`${Backend_url}/upload`, {
        method: "GET",
      });

      console.log(res)
      const {upload_url,key} = await res.json();
      console.log(upload_url)
      setUploading(true)

      

        await axios.post(`${Backend_url}/upload_complete`,{
        "storage_key":key,
        "max_downloads":maxDownloads,
        "expires_at":expiry,
        "filename":file.name,
        "status":"uploading",
        "content_type":file.type,
        "size":file.size

      })

      const resp = await axios.put(upload_url,file,{
        onUploadProgress: (progressEvent) => {
            if(progressEvent.total){
                var percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total)
                setProgress(percentCompleted)

            }
        }
      })
      console.log(resp)
       
       setUploading(false)

       //success toast

    }catch (err){
         
      console.error("Failed to update backend", err);
    

    //failed toast
  }

    

    };

    return (
        <div className="w-[600px] bg-[#0A051E] border border-purple-500/30 rounded-xl p-6 font-mono">
            
            <div className="flex items-center justify-between mb-4">
                <h1 className="text-xl tracking-wider">DROP CONFIGURATION</h1>
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-purple-500 rounded-full animate-ping"></div>
                    <span className="text-purple-400 text-sm">
                        QUANTUM ENCRYPTION: CHARGED
                    </span>
                </div>
            </div>
            <div className="border-purple-500/20 border-1 mb-4  mx-3"></div>


           
            <div className="mb-6">
                <h2 className="text-sm text-gray-400 mb-2">PAYLOAD</h2>
                <div className="bg-[#0F0B24] border-purple-500/30 border-1 rounded-xl p-3 flex items-center gap-2 text-gray-300">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-7-7z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M13 2v7h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="flex-1 text-sm">{file.name} - {(file.size / (1024 * 1024)).toFixed(2)} MB</span>
                </div>
            </div>

            {uploading ? (
                <UploadInfo progress={progress}/>
  
) : (
<UploadConfig expiry={expiry} setExpiry={setExpiry} maxDownloads={maxDownloads} setMaxDownloads={setMaxDownloads} />
            

)}

        
       
            <button
            onClick={handleUpload}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white py-4 rounded-lg transition duration-200 ease-in-out text-sm tracking-wider"
            >
               { uploading ? "Cancle" : "INITIATE DROP"}
            </button>
            
        </div>
    );
}



function UploadConfig({expiry,setExpiry,maxDownloads,setMaxDownloads}:{
    expiry : string,
    setExpiry : (expiry:string) => void,
    maxDownloads : number,
    setMaxDownloads : (maxDownloads:number)=>void

}){
    return <>
    <div className="grid grid-cols-2 gap-4 mb-6">
              
               


                <div>
                    <label className="block mb-2 text-sm text-gray-400">TIME UNTIL COLLAPSE</label>
                    <div className="relative">
                        <select
                            value={expiry}
                            onChange={(e) => setExpiry(e.target.value)}
                            className="w-full appearance-none bg-[#0F0B24] border border-purple-500/20 rounded-lg px-4 py-3 text-sm text-gray-300 focus:outline-none focus:border-purple-500/50"
                        >
                            <option>24 Hours</option>
                            <option>48 Hours</option>
                            <option>72 Hours</option>
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4">
                            <svg className="w-4 h-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Max Downloads */}
                <div>
                    <label className="block mb-2 text-sm text-gray-400">ACCESS LIMIT</label>
                    <input className="bg-[#0F0B24] border border-purple-500/20 rounded-lg px-4 py-3 text-sm text-gray-300 focus:outline-none focus:border-purple-500/50" placeholder="Default :Infinite "
                    value={maxDownloads}
                     onChange={(e) => setMaxDownloads(Number(e.target.value))}
                    ></input>

                </div>
            </div>
            </>
}