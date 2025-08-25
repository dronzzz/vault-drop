"use client"
import React from 'react'
import GenericCard from './GenericCard';
import FileDisplay from './FileDispaly';

export function DownloadCard({file}:{file:File}) {
    const handleDataStreaming = () =>{
       const x = 'a'

    }

    
    return (
        <GenericCard
        title={'RETRIEVAL CONFIGURATION'}
        buttonText={'RETRIEV DROP'}
        onClick={handleDataStreaming}
    >
        <FileDisplay file={file} />
    </GenericCard>

        

    );
}
