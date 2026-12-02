import { AsyncLocalStorage } from 'node:async_hooks'
import { MongoClient } from 'mongodb'

const keys = {
  catalog: ['slug'], guides: ['slug'], carts: ['sid', 'slug'], orders: ['code'],
  subscriptions: ['code'], accounts: ['id'], account_identities: ['provider', 'subject'],
  account_sessions: ['token_hash'], account_oauth: ['state_hash'],
  refill_demo_wallet: ['user_id', 'card_id']
}

export async function openMongoStore({ uri, database }) {
  if (!uri) throw new Error('MONGODB_URI is required')
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 })
  const db = client.db(database)
  const scopes = new AsyncLocalStorage()
  const options = () => ({ session: scopes.getStore() })
  const collection = name => db.collection(name)
  const find = (name, filter, sort) => collection(name).findOne(filter, { ...options(), sort })
  const all = (name, filter = {}, sort = { sequence: 1, _id: 1 }) =>
    collection(name).find(filter, options()).sort(sort).toArray()
  const insert = (name, document) => collection(name).insertOne(document, options())
  const update = (name, filter, changes, extra = {}) =>
    collection(name).updateOne(filter, changes, { ...options(), ...extra })
  const updateMany = (name, filter, changes) => collection(name).updateMany(filter, changes, options())
  const remove = (name, filter) => collection(name).deleteMany(filter, options())
  const take = (name, filter) => collection(name).findOneAndDelete(filter, options())
  const transaction = fn => scopes.getStore() ? fn() :
    client.withSession(session => session.withTransaction(() => scopes.run(session, fn)))
  try {
    for (const [name, fields] of Object.entries(keys)) {
      const index = Object.fromEntries(fields.map(field => [field, 1]))
      await collection(name).createIndex(index, { unique: true })
    }
    await collection('accounts').createIndex({ email: 1 }, {
      unique: true, partialFilterExpression: { email: { $type: 'string' } }
    })
    await collection('subscriptions').createIndex({ user_id: 1, slug: 1 }, {
      unique: true, partialFilterExpression: { status: 'requested', user_id: { $type: ['number', 'string'] } }
    })
    await collection('refill_demo_wallet').createIndex({ user_id: 1 }, {
      unique: true, partialFilterExpression: { selected: 1 }
    })
    await collection('orders').createIndex({ user_id: 1, created: -1 })
    await collection('orders').createIndex({ sid: 1, user_id: 1 })
    await collection('subscriptions').createIndex({ sid: 1, user_id: 1 })
    await collection('account_sessions').createIndex({ user_id: 1 })
    await transaction(async () => {
      if (await find('app_metadata', { _id: 'native-collections-v1' })) return
      const previous = await find('pawbox_state', { _id: 'store' })
      const supported = new Set([...Object.keys(keys), 'messages'])
      for (const { name, rows } of previous?.state?.tables ?? []) {
        if (!supported.has(name)) continue
        for (const { snapshot_rowid, ...row } of rows) {
          const filter = Object.fromEntries((keys[name] || ['id']).map(field => [field, row[field]]))
          const document = { ...row, sequence: snapshot_rowid }
          if (typeof document.document === 'string') document.document = JSON.parse(document.document)
          await update(name, filter, { $setOnInsert: document }, { upsert: true })
        }
      }
      await insert('app_metadata', { _id: 'native-collections-v1', imported: new Date() })
    })
  } catch (error) {
    await client.close()
    throw error
  }
  return { find, all, insert, update, updateMany, remove, take, transaction, close: () => client.close() }
}
