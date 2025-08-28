import { useProgressStore } from "@/store/useProgress";
import streamSaver from "streamsaver"
import { ProgressTracker } from "./ProgressTracker";
// import { WritableStream  } from "web-streams-polyfill";
// const readable = new ReadableStream();

// const this.fileSize = sizeHeader ? parseInt(sizeHeader) : undefined;
// if (!window.WritableStream) {
//     streamSaver.WritableStream = WritableStream;
//     window.WritableStream = WritableStream;
// }

const Backend_url = process.env.NEXT_PUBLIC_BACKEND_URL

export class Downloader {
    private url: string;
    private fileName: string;
    private fileSize: number;
    private endByte: number;
    private chunkSize: number;
    private downloadedBytes: number;
    private controller: AbortController;
    private streamWriter: WritableStreamDefaultWriter<Uint8Array>;
    private delay: number = 1000;
    private retries: number = 3;
    private fileId: string;
    private tracker: ProgressTracker;
    private onComplete: () => void;
    constructor(url: string, filename: string, size: number, onComplete: () => void, fileId: string) {
        this.url = url
        this.fileName = filename;
        this.fileSize = size;
        this.endByte = 0;
        this.chunkSize = this.getOptimalChunkSize(size);
        this.downloadedBytes = 0;
        this.fileId = fileId
        this.controller = new AbortController();
        this.getStreamWrite();
        this.tracker = new ProgressTracker(size)
        this.onComplete = onComplete
    }



    private getStreamWrite = () => {
        const fileStream = streamSaver.createWriteStream(this.fileName, {
            size: this.fileSize,
            writableStrategy: undefined, // (optional)
            readableStrategy: undefined  // (optional)
        })


        this.streamWriter = fileStream.getWriter();
    }

    private getOptimalChunkSize(fileSize: number): number {
        if (fileSize < 10 * 1024 * 1024) return 1024 * 1024;     // 1MB for < 10MB
        if (fileSize < 100 * 1024 * 1024) return 4 * 1024 * 1024;     // 4MB for < 100MB
        if (fileSize < 1024 * 1024 * 1024) return 8 * 1024 * 1024; // 8MB for < 1GB
        return 10 * 1024 * 1024; // 10MB for >= 1GB
    }



    StartDownload = async () => {
        if (!this.streamWriter) {
            this.getStreamWrite()
        }
        const { updateProgress } = useProgressStore.getState();


        try {
            while (this.downloadedBytes < this.fileSize) {
                this.endByte = Math.min(this.downloadedBytes + this.chunkSize - 1, this.fileSize - 1);
                const response = await this.retryFetch(this.url, {
                    signal: this.controller.signal,
                    headers: {
                        'Range': `bytes=${this.downloadedBytes}-${this.endByte}`
                    }
                })

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                const reader = response.body?.getReader()

                while (true) {
                    const { done, value } = await reader?.read()
                    if (done) {
                        console.log('Stream finished.');
                        break;
                    }
                    await this.streamWriter.write(value)
                    console.log(value)
                    this.downloadedBytes += value.length
                    console.log('downlaod lenth', this.downloadedBytes)
                    console.log('size of file is ', this.fileSize)

                    if (this.fileSize && Number(this.fileSize) > 0) {
                        updateProgress(this.tracker.updateProgress(this.downloadedBytes))
                    }

                }

            }
        } catch (err) {

            if (err.name == "AbortError") {
                console.log("fetch abort")
            }

            // await this.streamWriter.abort()
            return
        }
        this.streamWriter.close()
        this.onComplete()

    }

    private refreshPresignedUrl = async () => {
        try {
            const resp = await fetch(`${Backend_url}/download/${this.fileId}`)
            const { download_url } = await resp.json();
            this.url = download_url

        } catch (error) {
            console.log(error)

            throw new Error("Server Error.")
        }

    }

    private retryFetch = async (url: string, options: RequestInit) => {
        for (let i = 0; i < this.retries; i++) {

            try {
                const response = await fetch(url, options)
                if (!response.ok && response.status >= 500) throw new Error(`Server error: ${response.status}`);
                if (!response.ok && response.status === 403) {
                    await this.refreshPresignedUrl()
                }
                return response;
            } catch (error) {
                console.log('fetch failed retrying')
                await new Promise((resolve) => setTimeout(resolve, this.delay * i * 2))


            }

        }
        this.pause()
        throw new Error('Download failed! Max retries exceeded');
    }
    pause = () => {
        this.controller.abort()
        this.controller = new AbortController();
    }

    resume = async () => {
        await this.StartDownload()
    }


    cancle = () => {
        this.controller.abort();
        this.controller = new AbortController();
        this.downloadedBytes = 0;
        this.endByte = 0;


    }


}
