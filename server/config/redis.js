const { createClient } = require('redis')

const client = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  socket: {
    reconnectStrategy: (retries) => Math.min(retries * 100, 3000),
  },
})

client.on('error',        err  => console.error('❌ Redis error:', err.message))
client.on('connect',      ()   => console.log('🔴 Redis connected'))
client.on('reconnecting', ()   => console.log('🔄 Redis reconnecting...'))

// Connect once on startup
client.connect().catch(err => console.error('❌ Redis connect failed:', err.message))

module.exports = client
