export class ProgressTracker {
    private downloadedBytes: number = 0;
    private fileSize: number;
    private startTime: number;
    private speedBuffer: number[] = [];
    private lastTime: number;

    constructor(size: number) {
        this.fileSize = size;
        this.startTime = Date.now()
        this.lastTime = Date.now()
    }


    updateProgress = (newBytes: number) => {
        const now = Date.now()

        const timeDelta = (now - this.lastTime) / 1000;
        const byteDelta = newBytes - this.downloadedBytes;
        const currentSpeed = timeDelta > 0 ? byteDelta / timeDelta : 0

        this.speedBuffer.push(currentSpeed)
        if (this.speedBuffer.length > 10) this.speedBuffer.shift()
        this.downloadedBytes = newBytes

        return this.getProgress();
    }

    getProgress = () => {

        const elapsedTime = (Date.now() - this.startTime) / 1000;

        const speed = this.speedBuffer.length < 1 ? this.downloadedBytes / elapsedTime : this.speedBuffer.reduce((a, b) => a + b, 0) / this.speedBuffer.length;
        const progress = Math.floor((this.downloadedBytes / this.fileSize) * 100);
        const eta = speed > 0 ? (this.fileSize - this.downloadedBytes) / speed : Infinity;


        return { speed, eta, progress, downloadedBytes: this.downloadedBytes }
    }

    reset = () => {
        this.downloadedBytes = 0;
        this.startTime = Date.now();
        this.lastTime = Date.now();
        this.speedBuffer = [];
    }
}

