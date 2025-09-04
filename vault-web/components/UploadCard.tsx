"use client";
import React, { useEffect, useRef, useState } from "react";
import { UploadInfo } from "./UploadInfo";
import { toast } from "sonner";
import { UploadConfig } from "./UploadConfig";
import FileDisplay from "./FileDispaly";
import LinkCard from "./LinkCard";
import GenericCard from "./GenericCard";
import { Uploader } from "@/utils/Uploader";
const frontend_url = process.env.NEXT_PUBLIC_FRONTEND_URL


export function UploadCard({ file, setFile }: { file: File, setFile: (file: File | null) => void }) {
    const [expiry, setExpiry] = useState<number>(24);
    const [maxDownloads, setMaxDownloads] = useState<number | undefined>();
    const [uploading, setUploading] = useState<boolean>(false);
    const [uploadState, setUploadState] = useState<UploadState>('config')
    const [shareLink, setShareLink] = useState<string>('')
    const [monitorLink, setMonitorLink] = useState<string>('')
    const [isPaused, setIsPaused] = useState(false);
    const [uploader, setUploader] = useState<Uploader>();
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
        if (!maxDownloads) return;

        try {
            if (!uploader) {
                const u = new Uploader(file, maxDownloads, expiry, {

                    onError: (msg) => {
                        toast.error(`Upload error: ${msg}`);
                        setIsPaused(true);
                    },
                    onComplete: (fileId) => {
                        toast.success('Upload complete');
                        setMonitorLink(`${frontend_url}/monitor/${fileId}`)
                        setShareLink(`${frontend_url}/download/${fileId}`)
                        setUploadState('success')
                        setIsPaused(false);
                    },
                    onPause: () => {
                        toast.info('Upload paused');
                        setIsPaused(true);
                    },
                    onResume: () => {
                        toast.info('Resuming upload');
                        setIsPaused(false);
                    }
                });

                setUploader(u);
                setUploadState('upload')
                await u.startUpload();
            }
        } catch (error: any) {
            toast.error(error?.message || 'Upload failed');
            setIsPaused(true);
        }

    };



    const handleCancle = () => {
        uploader?.cancel()
        setFile(null)
        setUploadState('config')
    }

    const handleNewDrop = () => {
        setFile(null)
        setShareLink('')
        setMonitorLink('')
    }

    const handlePause = () => {
        if (uploader) {
            uploader.pause();
            toast.info('Upload paused');
            setIsPaused(true);
        }
    };

    const handleResume = () => {
        if (uploader) {

            uploader.resume();
            toast.info('Upload resumed');
            setIsPaused(false);
        }
    };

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
                    <UploadInfo size={file.size} isPaused={isPaused} onPause={handlePause} onResume={handleResume} label={"downloaded"} />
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



