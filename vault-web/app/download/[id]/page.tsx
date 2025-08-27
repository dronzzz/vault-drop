
import axios from "axios";
import { DownloadCard } from "../../../components/DownloadCard";
import Hero from "../../../components/Hero";
import { redirect, RedirectType } from "next/navigation";



const Backend_url = process.env.NEXT_PUBLIC_BACKEND_URL


async function getFileData(key: string) {
  try {

    const resp = await axios.get(`${Backend_url}/metadata/${key}`)

    const {
      id,
      filename,
      content_type,
      created_at,
      size_bytes:size,
    } = resp.data.metadata;

    return { id ,filename, content_type, created_at, size }
  } catch (err) {
    console.error(err)
    console.error("Error fetching file data ")
    return null
  }
}

export default async function ({ params }: {
  params: {
    id: string
  }
}) {
  const key = (await params).id;
  const file = await getFileData(key)

  if (!file) {

    redirect("/?error=file-not-found", RedirectType.push)
  }


  return (
    <Hero enableDragDrop={false}>
      <DownloadCard
      id={file.id}
        filename={file.filename}
        contentType={file.content_type}
        createdAt={file.created_at}
        size={file.size}
      />
    </Hero>
  );
}