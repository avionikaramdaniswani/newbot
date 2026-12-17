const oldTitle=/^[0-9]{1,20}$/
const oldEpisode=/^[0-9]{1,20}-[0-9]{1,20}$/

// Keep old tabs from reintroducing retired titles on the next profile sync.
export function cleanDramaData(data){
  for(const field of ['saved','recent','liked']){
    if(Array.isArray(data[field]))data[field]=data[field].filter(item=>!oldTitle.test(item?.slug))
  }
  if(Array.isArray(data.progress))data.progress=data.progress.filter(item=>!oldEpisode.test(item?.id))
}

export async function purgeDramaBox(db){
  const profiles=db.collection('drama_profiles')
  const pull={'data.saved':{slug:oldTitle},'data.recent':{slug:oldTitle},'data.liked':{slug:oldTitle},'data.progress':{id:oldEpisode}}
  const filter={$or:Object.entries(pull).map(([field,match])=>({[field]:{$elemMatch:match}}))}
  await profiles.updateMany(filter,{$pull:pull,$inc:{version:1}})
  await profiles.updateMany({'nowPlaying.series':oldTitle},{$unset:{nowPlaying:1}})
  await db.collection('drama_rooms').deleteMany({episode:oldEpisode})
  await db.collection('drama_comments').deleteMany({episode:oldEpisode})
}
