"use client"
import {  useState } from "react";
import Hero from "./Hero";
import { UploadCard } from "./UploadCard";

export default function Landing() {
  const [file, setFile] = useState<File | null>(null);
 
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
