interface GenericCardProps{
    title:string;
    buttonText:string;
    children:React.ReactNode;
    onClick: () => void;
}

export default function GenericCard({title,buttonText,onClick,children}:GenericCardProps){
    return (

        <div className="w-[600px] bg-[#0A051E] border border-purple-500/30 rounded-xl p-6 font-mono">

            <div className="flex items-center justify-between mb-4">
                <h1 className="text-xl tracking-wider">{title}</h1>
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-purple-500 rounded-full animate-ping"></div>
                    <span className="text-purple-400 text-sm">
                        QUANTUM ENCRYPTION: CHARGED
                    </span>
                </div>
            </div>
            <div className="border-purple-500/20 border-1 mb-4  mx-3"></div>


          {children}


            <button
                onClick={onClick}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white py-4 rounded-lg transition duration-200 ease-in-out text-sm tracking-wider"
            >
                {buttonText}
            </button>

        </div>

    );

}