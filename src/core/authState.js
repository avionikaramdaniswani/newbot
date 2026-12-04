import { BufferJSON, initAuthCreds, proto } from '@itsliaaa/baileys'

export async function openAuth(collection) {
  const encode = value => JSON.stringify(value, BufferJSON.replacer)
  const decode = value => JSON.parse(value, BufferJSON.reviver)
  const put = (_id, value) => ({
    updateOne: { filter: { _id }, update: { $set: { value: encode(value) } }, upsert: true }
  })
  const saved = await collection.findOne({ _id: 'creds' })
  const creds = saved ? decode(saved.value) : initAuthCreds()
  const keys = {
    async get(type, ids) {
      const rows = await collection.find({ _id: { $in: ids.map(id => type + ':' + id) } }).toArray()
      return Object.fromEntries(rows.map(row => {
        const value = decode(row.value)
        return [row._id.slice(type.length + 1), type === 'app-state-sync-key'
          ? proto.Message.AppStateSyncKeyData.fromObject(value) : value]
      }))
    },
    async set(data) {
      const updates = Object.entries(data).flatMap(([type, entries]) =>
        Object.entries(entries).map(([id, value]) => {
          const key = type + ':' + id
          return value == null ? { deleteOne: { filter: { _id: key } } } : put(key, value)
        }))
      if (updates.length) await collection.bulkWrite(updates)
    }
  }
  return { state: { creds, keys }, save: () => collection.bulkWrite([put('creds', creds)]) }
}
