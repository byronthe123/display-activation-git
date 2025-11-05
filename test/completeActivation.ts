import { db } from "../db";

const test = require('node:test');
const assert = require('node:assert');

test('completeActivation', async () => {
    const data = {
        code: '12345',
        userId: 'byron@test.com',
        apiKey: 'this-is-a-random-key',
        apiUrl: 'test test test',
        settings: { unit: 'test' }
    }

    const {
        code, userId, apiKey, apiUrl, settings
    } = data;

    const result = await db.raw(
        `EXEC sp_CompleteActivation 
                @Code = ?, 
                @UserId = ?, 
                @ApiKey = ?, 
                @ApiUrl = ?, 
                @Settings = ?`,
        [code, userId, apiKey, apiUrl, JSON.stringify(settings || {})]
    );

    console.log(result);
    assert.ok(result, 'should be truthy');
});
