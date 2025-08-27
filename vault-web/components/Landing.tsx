"use client"
import {  useEffect, useState } from "react";
import Hero from "./Hero";
import { UploadCard } from "./UploadCard";
import { toast } from "sonner";
import { useSearchParams } from "next/navigation";

export default function Landing() {
  const [file, setFile] = useState<File | null>(null);

  const searchParams = useSearchParams();
  useEffect(()=>{
     if (searchParams.get("error") === "file-not-found") {
      console.log("called ")
    toast.error("File expired or didn't exist");
  }
  },[])
 
  const handleFileDrop = (droppedFile: File) => {
    setFile(droppedFile);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (uploadedFile) {
      setFile(uploadedFile);
    }
  };

  return (
    <Hero onFileDrop={handleFileDrop} enableDragDrop={true}>
   { !file &&  (
    <label className="cursor-pointer">
            <input type="file" className="hidden" onChange={handleFileUpload} />
            <div className="p-6 border border-purple-400/50 rounded-xl hover:bg-purple-900/20 transition">
              Drag & Drop or Click to Upload
            </div>
          </label>
        )}
          {file && <UploadCard file={file} setFile={setFile} /> }
   </Hero>
  );
}
