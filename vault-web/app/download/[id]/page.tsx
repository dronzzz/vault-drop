
import axios from "axios";
import { DownloadCard } from "../../../components/DownloadCard";
import Hero from "../../../components/Hero";

const Backend_url = process.env.NEXT_PUBLIC_BACKEND_URL


async function getFileData(key: string) {
  try {

    const resp = await axios.get(`${Backend_url}/metadata/${key}`)
   
    const {
      filename,
      content_type,
      created_at,
    } = resp.data.metadata;
   

    const file = new File(
      ["File is available for download"],
      filename,
      {
        type: content_type || "application/octet-stream",
        lastModified: new Date(created_at).getTime()
      }
    );
    console.log("files",file)
    return file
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
  console.log(key)
  console.log(file)

  //fix endpoint resp return format 


  if (!file) {
    return (
      <Hero enableDragDrop={false}>
        <p className="text-red-500">Failed to load file data. Please try again later.</p>
      </Hero>
    );
  }


  return (
    <Hero enableDragDrop={false}>
      <DownloadCard file={file}  />
    </Hero>
  );
}