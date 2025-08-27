import { create } from 'zustand'

type ProgressData = {
    progress: number,
    speed: number,
    eta: number,
    downloadedBytes: number,
    startTime : number
}
type ProgessStore = {
    progressData: ProgressData;
    updateProgress : (data:Partial<ProgressData>) => void;
}

export const useProgressStore = create<ProgessStore>((set) => ({
    progressData : {
        progress: 0,
            speed: 0,
            eta: 0,
            downloadedBytes: 0,
            startTime:  Date.now()
    },
    updateProgress:(data) => set((state) => ({
        progressData : {
            ...state.progressData,
            ...data
        },

}))

}))