import {Client,Databases,ID,Query} from 'appwrite'

const PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID?.trim();
const DATABASE_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID?.trim();
const COLLECTION_ID = import.meta.env.VITE_APPWRITE_COLLECTION_ID?.trim();

const missingConfig = [PROJECT_ID, DATABASE_ID, COLLECTION_ID].some((value) => !value);

const getAppwriteErrorMessage = (error) => {
  const message = error?.message || 'Unknown Appwrite error';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'your frontend URL';

  if (
    message.toLowerCase().includes('cors') ||
    message.toLowerCase().includes('access-control-allow-origin')
  ) {
    return `Appwrite blocked this request from ${origin}. Add ${origin} as a Web platform in your Appwrite project settings.`;
  }

  return message;
};

const client = new Client()
    .setEndpoint('https://sgp.cloud.appwrite.io/v1')
    .setProject(PROJECT_ID)

const database = new Databases(client);

export const updateSearchCount = async(searchTerm,movie) => {
  if (missingConfig) {
    console.error('Appwrite environment variables are missing. Check your Vite env values.');
    return;
  }

  try{
     const result = await database.listDocuments(DATABASE_ID,COLLECTION_ID,[
        Query.equal('searchTerm',searchTerm)
     ])

     if (result.documents.length>0){
        const doc = result.documents[0];
        await database.updateDocument(DATABASE_ID,COLLECTION_ID,doc.$id,{
            count:doc.count + 1
        })
     }else{
        await database.createDocument(DATABASE_ID,COLLECTION_ID,ID.unique(),{
            searchTerm,
            count: 1,
            title: movie.title,
            movie_id:movie.id,
            poster_url: movie.poster_path || '/no-movie.png',
        })
     }
  }catch(error){
    console.error('Appwrite search metric update failed:', getAppwriteErrorMessage(error));
  }
}

export const getTrendingMovies = async () =>{
    if (missingConfig) {
        console.error('Appwrite environment variables are missing. Check your Vite env values.');
        return [];
    }

    try{
        const result = await database.listDocuments(DATABASE_ID,COLLECTION_ID,[
            Query.limit(5),
            Query.orderDesc("count"),
        ])
        return result.documents;
    }catch(error){
        console.error('Appwrite trending fetch failed:', getAppwriteErrorMessage(error));
        return [];
    }
}
