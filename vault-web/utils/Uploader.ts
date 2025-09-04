import { useProgressStore } from "@/store/useProgress";
import { ProgressTracker } from "./ProgressTracker";
const Backend_url = process.env.NEXT_PUBLIC_BACKEND_URL
import AwsS3 from '@uppy/aws-s3';
import Uppy from "@uppy/core";

interface UploaderOptions {
    onError?: (msg: string) => void;
    onPause?: () => void;
    onResume?: () => void;
    onComplete?: (fileId: string) => void;
    onStatusChange?: (status: 'uploading' | 'paused' | 'failed' | 'complete') => void;
}




export class Uploader {
    private file: File;
    private size: number;
    private retries: number = 3;
    private delay: number = 1000;
    private maxDownloads: number;
    private expiresAt: number;
    private uploadId: string | null = null
    private isMultipart: boolean = false;
    private uploadedBytes: number = 0;
    private storageKey: string | null = null;
    private tracker: ProgressTracker;
    private fileId: string | null = null;
    private callbacks: UploaderOptions
    private uppy: Uppy;
    private partSize: number | null = null
    private signedUrlCache: Map<number, string> = new Map();
    private lastProgressUpdate: number = 0;
    private progressUpdateThrottle: number = 100; 


    constructor(file: File, maxDownloads: number, expiresAt: number, callbacks: UploaderOptions) {
        this.file = file
        this.size = file.size
        this.maxDownloads = maxDownloads
        this.expiresAt = expiresAt
        this.tracker = new ProgressTracker(file.size)
        this.networkListeners()
        this.callbacks = callbacks;
        // this.spawnWorker(5);
        this.uppy = new Uppy({
            debug: true,
            autoProceed: false,
            allowMultipleUploads: false,
        });

    }

    private networkListeners = () => {
        window.addEventListener('online', () => {
            if (this.uploadedBytes < this.size) {

                this.resume()
            }
        })

        window.addEventListener('offline', () => {
            this.pause()
        })
    }

    private resetState = () => {
        this.uploadedBytes = 0;
        this.fileId = null;
        this.uploadId = null;
        this.storageKey = null;
        this.signedUrlCache.clear();
        this.tracker.reset();
    };

    private getChunkSize = async(size:number) =>{

        const response = await this.retryFetch(
        `${Backend_url}/multi/chunk-size?size=${size}`,
        { method: "GET" }
    );

    if (!response?.ok) {
        console.log("Failed to get chunk size");
        throw new Error("Failed to get chunk size");
    }

    const data = await response.json();
    console.log('part size from backedn is',data.partSize)
    this.partSize = data.partSize;

    if (!this.partSize) {
        throw new Error('Custom partSize not set from backend');
    }

    console.log('set partsize to ', this.partSize);
    return this.partSize;

    }
    
    
    startUpload = async() => {
        console.log("called uppy uploader ")
        
        if (this.size <= 0) {
            const msg = 'Invalid file size'
            this.callbacks.onError?.(msg);
            throw new Error(msg);
        }
        this.partSize = await this.getChunkSize(this.size);
        console.log('Pre-fetched custom partSize:', this.partSize);
        
        this.resetState();

        this.uppy.use(AwsS3, {
            shouldUseMultipart: (fileData: any) => {
                const threshold = Number(process.env.NEXT_PUBLIC_MIN_UPLOAD_SIZE) || 10 * 1024 * 1024;
                if (threshold < fileData.size) this.isMultipart = true
                return fileData.size > threshold;
            },


            limit: Number(process.env.NEXT_PUBLIC_CONCURRENCY) || 4,
            retryDelays: [0, 1000, 3000, 5000, 10000],


            createMultipartUpload: async (fileData: any) => {
                console.log("called create mulitpart")

                const response = await this.retryFetch(`${Backend_url}/multi/init-upload`, {
                    method: "POST",
                    body: JSON.stringify({
                        filename: this.file.name,
                        contentType: this.file.type,
                        size: this.file.size,
                        status: "uploading",
                        maxDownloads: this.maxDownloads,
                        expiresAt: this.expiresAt
                    })
                })

                if (!response.ok) throw new Error("Failed to create multipart upload");
                const data = await response.json();
               
                const { uploadId, key, partSize, fileId } = data
                this.uploadId = uploadId
                this.storageKey = key
                this.fileId = fileId
                this.partSize = partSize
                return { uploadId: this.uploadId!, key: this.storageKey! };
            },
            getChunkSize: (file: any) => {
                
                if (!this.partSize) {
                    console.warn('partSize not set, using fallback');
                    return 10 * 1024 * 1024; // 10MB fallback
                }
                console.log('Using partSize:', this.partSize);
                return this.partSize;
            },

            listParts: async (fileData: any, { uploadId, key }: any) => {
                try {
                    const response = await this.retryFetch(`${Backend_url}/multi/list`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ uploadId, key }),
                    });
                    
                    if (!response?.ok) {
                        console.log("List parts failed, returning empty array");
                        return [];
                    }
                    
                    const data = await response.json();
                    if (data.parts && Array.isArray(data.parts)) {
                       
                        return data.parts.map((part: any) => ({
                            PartNumber: part.PartNumber,
                            ETag: part.ETag,
                            Size: part.Size
                        }));
                    }
                    
                    return [];
                } catch (error) {
                    console.log("List parts error:", error);
                    return [];
                }
            },
           
            signPart: async (fileData: any = this.file, { uploadId, key, partNumber, signal }: any) => {
               
                const cachedUrl = this.signedUrlCache.get(partNumber);
                if (cachedUrl) {
                    console.log(`Using cached URL for part ${partNumber}`);
                    return { url: cachedUrl, headers: {} };
                }

              
                console.log(`Fetching URLs for part ${partNumber}`);
                const payload = { key, uploadId, partNumber };
                const res = await fetch(`${Backend_url}/multi/part`, {
                    method: "POST",
                    body: JSON.stringify(payload),
                    signal,
                });

                if (!res?.ok) throw new Error("Failed to get presigned part URL");

                const json = await res.json();
                const urls = json.Upload_urls || [];

                if (!Array.isArray(urls)) throw new Error("Invalid presigned URLs returned");

               
                urls.forEach((urlData: any) => {
                    this.signedUrlCache.set(urlData.partNumber, urlData.url);
                });

                const match = urls.find((u: any) => Number(u.partNumber) === Number(partNumber));
                if (!match) throw new Error("Presigned URL for requested part not found");
                
                console.log(`Cached ${urls.length} URLs, total cached: ${this.signedUrlCache.size}`);
                return { url: match.url, headers: {} };
            },

            completeMultipartUpload: async (fileData: any, { uploadId, key, parts }: any) => {
              
                const payload = {
                    uploadId,
                    key,
                    parts: parts.map((p: any) => ({ ETag: p.ETag, partNumber: p.PartNumber })),
                    fileId: this.fileId,
                };
                const res = await this.retryFetch(`${Backend_url}/multi/complete`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                if (!res?.ok) {
                    const txt = await res?.text() || "Unknown error";
                    throw new Error("Failed to complete multipart upload: " + txt);
                }
                return await res.json();
            },

            abortMultipartUpload: async (fileData: any, { uploadId, key }: any) => {
                await this.retryFetch(`${Backend_url}/multi/abort`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ uploadId, key, "fileId": this.fileId }),
                });
            },

            
            getUploadParameters: async (fileData: any) => {     //direct single upload
                const payload = {
                    filename: fileData.name,
                    contentType: fileData.type || "application/octet-stream",
                    size: fileData.size,
                    status: "uploading",
                    maxDownloads: this.maxDownloads,
                    expiresAt: this.expiresAt,
                };
                const res = await this.retryFetch(`${Backend_url}/upload`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                if (!res.ok) throw new Error("Failed to get single upload parameters");
                const json = await res.json();
                this.storageKey = json.key;
                this.fileId = json.fileId;
                return {
                    method: "PUT",
                    url: json.uploadUrl,
                    fields: json.fields || {},
                    headers: { "Content-Type": fileData.type || "application/octet-stream" },
                };
            },
        });


        
        this.uppy.on("upload-progress", (file, progress) => {
            const now = Date.now();
            if (now - this.lastProgressUpdate >= this.progressUpdateThrottle) {
                const bytesUploaded = progress.bytesUploaded || 0;
                const { updateProgress } = useProgressStore.getState();
                updateProgress(this.tracker.updateProgress(bytesUploaded));
                this.lastProgressUpdate = now;
            }
        });

        this.uppy.on("complete", async (result) => {
        this.uploadedBytes = 0;

            if (result.successful && result.successful.length > 0) {
                if (!this.isMultipart) {
                    await this.retryFetch(`${Backend_url}/upload`, {
                        method: "POST",
                        body: JSON.stringify({
                            status: "active",
                            fileId: this.fileId

                        })
                    });
                }
                
                this.callbacks.onComplete?.(String(this.fileId || ""));
                this.callbacks.onStatusChange?.("complete");
            }
        });

        this.uppy.on("upload-error", (file, error) => {
            this.callbacks.onError?.(error?.message || "Upload error");
            this.callbacks.onStatusChange?.("failed");
        });

        this.uppy.on("error", async (err) => {
            if (!this.isMultipart) {
                await this.retryFetch(`${Backend_url}/upload`, {
                    method: "POST",
                    body: JSON.stringify({
                        status: "failed",
                        fileId: this.fileId

                    })
                });
            }
            this.callbacks.onError?.(err?.message || String(err));
            this.callbacks.onStatusChange?.("failed");
        });

        this.uppy.addFile({
            name: this.file.name,
            type: this.file.type,
            data: this.file,
        });

        this.uppy.upload();
    }




    private retryFetch = async (url: string, options: RequestInit, ErrorMsg = "Server Error") => {
        for (let i = 0; i < this.retries; i++) {

            try {
                const response = await fetch(url, options)
                if (!response.ok) {

                    if (response.status >= 500) throw new Error(`Server error: ${response.status}`);
                    // if (response.status === 403) await this.getPartUrls(this.partNumber)
                    else throw new Error(`Client error: ${response.status}`);

                }
                return response;
            } catch (error) {
                console.log('fetch failed retrying')
                await new Promise((resolve) => setTimeout(resolve, this.delay * Math.pow(2, i)))
                if (i === this.retries - 1) {
                    this.callbacks.onError?.('Server Not Responding')
                    this.callbacks.onError?.('Retry in a minute')


                    this.pause()
                    throw new Error(ErrorMsg);
                }


            }

        }
    }

    pause = () => {
        this.uppy.pauseAll();
        this.callbacks.onPause?.();
        this.callbacks.onStatusChange?.('paused');
    };

    resume = async () => {
        this.callbacks.onResume?.();
        this.uppy.resumeAll();
    };

    cancel = () => {
        this.uppy.cancelAll();
        this.resetState();
        
        this.callbacks.onError?.('Upload cancelled by user.');
    };

}



