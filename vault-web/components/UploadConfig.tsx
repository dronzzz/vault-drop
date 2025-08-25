export function UploadConfig({expiry,setExpiry,maxDownloads,setMaxDownloads}:{
    expiry : number,
    setExpiry : (expiry:number) => void,
    maxDownloads : number | undefined,
    setMaxDownloads : (maxDownloads:number | undefined)=>void

}){
    return <>
    <div className="grid grid-cols-2 gap-4 mb-6">
              
               


                <div>
                    <label className="block mb-2 text-sm text-gray-400">TIME UNTIL COLLAPSE</label>
                    <div className="relative">
                        <select
                            value={expiry}
                            onChange={(e) => setExpiry(Number(e.target.value))}
                            className="w-full appearance-none bg-[#0F0B24] border border-purple-500/20 rounded-lg px-4 py-3 text-sm text-gray-300 focus:outline-none focus:border-purple-500/50"
                        >
                            <option value="1" >1 Hours</option>
                            <option value="3" >3 Hours</option>
                            <option value="6" >6 Hours</option>
                            <option value="12" >12 Hours</option>
                            <option value="24" >24 Hours</option>
                            <option value="48" >48 Hours</option>
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4">
                            <svg className="w-4 h-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Max Downloads */}
                <div>
                    <label className="block mb-2 text-sm text-gray-400">ACCESS LIMIT</label>
                    <input className="bg-[#0F0B24] border border-purple-500/20 rounded-lg px-4 py-3 text-sm text-gray-300 focus:outline-none focus:border-purple-500/50" placeholder="Default :Infinite "
                    value={maxDownloads}
                     onChange={(e) => setMaxDownloads(Number(e.target.value))}
                    ></input>

                </div>
            </div>
            </>
}