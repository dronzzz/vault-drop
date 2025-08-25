"use client";
import React, { useEffect, useRef, useState } from "react";
import { UploadInfo } from "./UploadInfo";
import axios from "axios";
import { toast } from "sonner";
import { UploadConfig } from "./UploadConfig";
import FileDisplay from "./FileDispaly";
import LinkCard from "./LinkCard";
import GenericCard from "./GenericCard";
const Backend_url = process.env.NEXT_PUBLIC_BACKEND_URL

export function UploadCard({ file, setFile }: { file: File, setFile: (file: File | null) => void }) {
    const [expiry, setExpiry] = useState<number>(24);
    const [maxDownloads, setMaxDownloads] = useState<number | undefined>();
    const [uploading, setUploading] = useState<boolean>(false);
    const [progress, setProgress] = useState(0);
    const [uploadState, setUploadState] = useState<UploadState>('config');
    const [uploadController, setUploadController] = useState<AbortController | null>(null);
    const[shareLink,setShareLink] = useState<string>('')
    const[monitorLink,setMonitorLink] = useState<string>('')
    const cardRef = useRef(null)

    type UploadState = 'config' | 'upload' | 'success';
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent | TouchEvent) => {
            if (!uploading && cardRef.current && !cardRef.current.contains(e.target as Node)) {
                setFile(null)
            }
        }
        document.addEventListener("click", handleClickOutside)
        document.addEventListener("touchstart", handleClickOutside)
        return () => {
            document.removeEventListener("click", handleClickOutside)
            document.removeEventListener("touchstart", handleClickOutside)

        }
    }, [uploading, setFile])


    const handleUpload = async () => {
        if (!file) return;

        let currentFileId: string | null = null;

        try {
            const controller = new AbortController();
            setUploadController(controller)


            const res = await fetch(`${Backend_url}/upload`, {
                method: "GET",
            });


            const { upload_url, key } = await res.json();
            console.log(upload_url)
            setUploading(true)
            setUploadState('upload')



            const response = await axios.post(`${Backend_url}/upload_register`, {
                "storage_key": key,
                ...(maxDownloads !== undefined && { max_downloads: maxDownloads }),
                "expires_at": expiry,
                "filename": file.name,
                "status": "uploading",
                "content_type": file.type,
                "size": file.size

            })

            const { file_id } = response.data;
            currentFileId = file_id
            setShareLink(`${Backend_url}/download/${key}`)
            setMonitorLink(`${Backend_url}/monitor/${key}`)

            const resp = await axios.put(upload_url, file, {
                signal: controller.signal,
                onUploadProgress: (progressEvent) => {
                    if (progressEvent.total) {
                        var percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total)
                        setProgress(percentCompleted)

                    }
                }
            })
            console.log(resp)

            await axios.post(`${Backend_url}/update_status`, {
                file_id: currentFileId,
                status: "active"
            }
            )

            // setUploading(false)
            setUploadState('success')
            toast.success("Uploaded");
            //success toast

        } catch (err) {
            try {
                await axios.post(`${Backend_url}/update_status`, {
                    file_id: currentFileId,
                    status: "failed"
                }
                )

            } catch (e) {
                console.error("Failed to update backend", e);
            }
            setUploadState('config');
            toast.error("An error occurred.");

            //failed toast
        }
    };

    const handleCancle = () =>{
        uploadController?.abort()
        setFile(null)
        setUploadState('config')
        setProgress(0)

    }

    const handleNewDrop = () => {
        setFile(null)
        setShareLink('')
        setMonitorLink('')
        setProgress(0)
    }

    const render = () => {
        switch (uploadState) {
            case 'config':
                return <>
                    <FileDisplay file={file} />
                    <UploadConfig expiry={expiry} setExpiry={setExpiry} maxDownloads={maxDownloads} setMaxDownloads={setMaxDownloads} />
                </>

            case 'upload':
                return <>
                    <FileDisplay file={file} />
                    <UploadInfo progress={progress} />
                </>

            case 'success':
                return <>
                    <FileDisplay file={file} />
                    <LinkCard shareLink={shareLink} monitorLink={monitorLink} />
                </>

            default:
                null
        }

    }

    const cardConfig = () => {
        switch (uploadState) {
            case 'config':
                return {
                    title: 'DROP CONFIGURATION',
                    buttonText: 'INITIATE DROP',
                    onButtonClick: handleUpload
                };

            case 'upload':
                return {
                    title: 'DROP IN PROGRESS',
                    buttonText: 'CANCLE',
                    onButtonClick: handleCancle
                };
            case 'success':
                return {
                    title: 'DROP COMPLETE',
                    buttonText: 'NEW DROP',
                    onButtonClick: handleNewDrop
                };
            default:
                return {
                    title: 'DROP CONFIGURATION',
                    buttonText: 'INITIATE DROP',
                    onButtonClick: handleUpload
                };
        }
    }

    return (
        <GenericCard
            title={cardConfig().title}
            buttonText={cardConfig().buttonText}
            onClick={cardConfig().onButtonClick}
        >
            {render()}
        </GenericCard>
    );
}



