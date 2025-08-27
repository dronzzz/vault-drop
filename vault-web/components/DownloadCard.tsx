"use client"
import React, { useEffect, useState } from 'react'
import GenericCard from './GenericCard';
import FileDisplay from './FileDispaly';
import { UploadInfo } from './UploadInfo';
import axios from 'axios';
import { toast } from 'sonner';
import { Downloader } from '@/utils/Downloader';

interface FileProps {
    id: any
    filename: string
    contentType: string
    createdAt: any
    size: number
}

const Backend_url = process.env.NEXT_PUBLIC_BACKEND_URL

export function DownloadCard({ id, filename,
    contentType,
    createdAt,
    size }: FileProps) {
    const [fileD, setFileD] = useState<File | null>(null);
    const [isDownloading, setIsDownloading] = useState<boolean>(false)
    const [downloader, setDownloader] = useState<Downloader>();
    const [isPaused, setIsPaused] = useState(false);


    useEffect(() => {
        const file = new File(
            ["File is available for download"],
            filename,
            {
                type: contentType,
                lastModified: new Date(createdAt).getTime(),
            }
        );


        setFileD(file)
    }, [])

    const getDownloadUrl = async (fileId: any) => {
        try {
            const resp = await axios.get(`${Backend_url}/download/${fileId}`)
            const { download_url } = resp.data;
            return download_url

        } catch (error) {
            throw new Error("Failed to get download URL.")
        }
    }


    const handleDownload = async () => {
        try {
            if (fileD) {
                const fileName = fileD.name

                setIsDownloading(true)
                const getUrl = await getDownloadUrl(id)
                if (getUrl) {
                    if (!downloader) {

                        const d = new Downloader(getUrl, fileName, size, () => { setIsDownloading(false); setIsPaused(false); }, id);
                        setDownloader(d)
                        d.StartDownload()
                    }
                }

            }
        } catch (error: any) {
            toast.error(error.message || "Download failed.");
            setIsPaused(true);
        }

    }

    const handlePause = () => {
        if (downloader) {
            downloader.pause();
            setIsPaused(true);
        }
    };

    const handleResume = () => {
        if (downloader) {
            downloader.resume();
            setIsPaused(false);
        }
    };

    if (!fileD) {
        return
    }

    return (
        <GenericCard
            title={'RETRIEVAL CONFIGURATION'}
            buttonText={isDownloading ? 'Downloading' : 'RETRIEV DROP'}
            onClick={handleDownload}
        >
            <FileDisplay file={fileD} originalSize={size} />
            {
                isDownloading &&
                <UploadInfo size={size} isPaused={isPaused} onPause={handlePause} onResume={handleResume} label={"downloaded"} />
            }

        </GenericCard>



    );
}
