const test = require('node:test')
const assert = require('node:assert/strict')
const { SmsQuoteActivateTaskHandler } = require('../dist/modules/cron/handlers/sms-quote-activate.handler')

test('每分钟刷新调用短信服务并记录生效、失效和缓存数量', async () => {
    const calls = []
    const handler = new SmsQuoteActivateTaskHandler(
        { get: () => 'token' },
        {
            async httpBaseSmsQuoteActivate(authorization, input) {
                calls.push([authorization, input])
                return { activated: 3, expired: 1, cached: 6 }
            }
        },
        { log() {} }
    )
    const result = await handler.execute()
    assert.equal(calls.length, 1)
    assert.deepEqual(result, {
        summary: '生效 3 条，失效 1 条，缓存变更 6 条',
        activated: 3,
        expired: 1,
        cached: 6
    })
})
