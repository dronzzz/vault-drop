interface FileDispalyProps { 
    file: File, 
    originalSize?: number 
}

export default function FileDisplay({ file, originalSize }: FileDispalyProps) {
    const fileSize = originalSize ? originalSize : file.size

    return <div className="mb-6">
        <h2 className="text-sm text-gray-400 mb-2">PAYLOAD</h2>
        <div className="bg-[#0F0B24] border-purple-500/30 border-1 rounded-xl p-3 flex items-center gap-2 text-gray-300">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-7-7z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M13 2v7h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="flex-1 text-sm truncate w-20">{file.name} - </span> <span>{FileSize(fileSize)}</span>
        </div>
    </div>
}


function FileSize(bytes: number): string {

    if (bytes < 1024) {
        return `${bytes} B`;
    } else if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(2)} KB`;
    } else if (bytes < 1024 * 1024 * 1024) {
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    } else {
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    }
}